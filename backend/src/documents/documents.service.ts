import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import {
  DocumentStatus,
  DocumentType,
  Prisma,
  ValidationSeverity,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { DOCUMENT_QUEUE } from '../jobs/job.constants';
import { StorageService } from './storage.service';
import { CorrectInvoiceDto } from './dto/correct-invoice.dto';
import { ListDocumentsQueryDto } from './dto/search-query.dto';
import { PipelineResult } from '../jobs/processing-runner.service';

const MIME_MAP: Record<string, DocumentType> = {
  'application/pdf': DocumentType.PDF,
  'image/jpeg': DocumentType.IMAGE,
  'image/png': DocumentType.IMAGE,
  'image/tiff': DocumentType.IMAGE,
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': DocumentType.SPREADSHEET,
  'application/vnd.ms-excel': DocumentType.SPREADSHEET,
  'text/csv': DocumentType.CSV,
  'application/csv': DocumentType.CSV,
};

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    @InjectQueue(DOCUMENT_QUEUE) private readonly queue: Queue,
  ) {}

  detectType(mimeType: string): DocumentType {
    return MIME_MAP[mimeType] ?? DocumentType.UNKNOWN;
  }

  async createUploads(
    files: Express.Multer.File[],
  ): Promise<Array<{ id: string; status: DocumentStatus }>> {
    const created = [];
    for (const file of files) {
      const { storagePath, checksum } = await this.storage.saveFile(file.originalname, file.buffer);
      const duplicate = await this.prisma.document.findFirst({
        where: { checksum, status: { not: DocumentStatus.FAILED } },
        include: { invoice: { include: { lineItems: true } } },
      });
      if (duplicate) {
        await this.prisma.validationIssue.create({
          data: {
            documentId: duplicate.id,
            code: 'DUPLICATE_FILE',
            message: `Duplicate upload detected (checksum ${checksum})`,
            severity: ValidationSeverity.WARNING,
          },
        });
      }
      const doc = await this.prisma.document.create({
        data: {
          originalName: file.originalname,
          mimeType: file.mimetype,
          storagePath,
          fileSize: file.size,
          documentType: this.detectType(file.mimetype),
          checksum,
          status: DocumentStatus.QUEUED,
          history: {
            create: { event: 'UPLOADED', details: { checksum } },
          },
        },
      });
      const job = await this.prisma.processingJob.create({
        data: { documentId: doc.id, status: DocumentStatus.QUEUED },
      });
      const bullJob = await this.queue.add(
        'process-document',
        { documentId: doc.id, jobId: job.id },
        { attempts: 3, backoff: { type: 'exponential', delay: 5000 } },
      );
      await this.prisma.processingJob.update({
        where: { id: job.id },
        data: { bullJobId: String(bullJob.id) },
      });
      created.push({ id: doc.id, status: doc.status });
    }
    return created;
  }

  async list(query: ListDocumentsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.DocumentWhereInput = {};
    if (query.status) {
      where.status = query.status as DocumentStatus;
    }
    const [items, total] = await Promise.all([
      this.prisma.document.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          invoice: true,
          _count: { select: { validationIssues: true } },
        },
      }),
      this.prisma.document.count({ where }),
    ]);
    return { items, total, page, limit };
  }

  async getById(id: string) {
    const doc = await this.prisma.document.findUnique({
      where: { id },
      include: {
        invoice: { include: { lineItems: { orderBy: { sortOrder: 'asc' } } } },
        validationIssues: { orderBy: { createdAt: 'asc' } },
        jobs: { orderBy: { createdAt: 'desc' } },
        history: { orderBy: { createdAt: 'desc' }, take: 50 },
      },
    });
    if (!doc) throw new NotFoundException('Document not found');
    return doc;
  }

  async getJobStatus(documentId: string) {
    const doc = await this.getById(documentId);
    const latestJob = doc.jobs[0];
    return {
      documentId,
      status: doc.status,
      errorMessage: doc.errorMessage,
      job: latestJob,
    };
  }

  async reprocess(documentId: string) {
    const doc = await this.getById(documentId);
    await this.prisma.document.update({
      where: { id: documentId },
      data: { status: DocumentStatus.QUEUED, errorMessage: null },
    });
    const job = await this.prisma.processingJob.create({
      data: { documentId, status: DocumentStatus.QUEUED, attempt: (doc.jobs[0]?.attempt ?? 0) + 1 },
    });
    const bullJob = await this.queue.add('process-document', {
      documentId,
      jobId: job.id,
    });
    await this.prisma.processingJob.update({
      where: { id: job.id },
      data: { bullJobId: String(bullJob.id) },
    });
    return { documentId, status: DocumentStatus.QUEUED, jobId: job.id };
  }

  async applyPipelineResult(documentId: string, jobId: string, result: PipelineResult) {
    const status =
      result.status === 'failed'
        ? DocumentStatus.FAILED
        : result.validation_issues.some((v) => v.severity === 'ERROR')
          ? DocumentStatus.NEEDS_REVIEW
          : DocumentStatus.COMPLETED;

    await this.prisma.$transaction(async (tx) => {
      await tx.document.update({
        where: { id: documentId },
        data: {
          status,
          errorMessage: result.error ?? null,
          extractedText: result.extracted_text,
          pageCount: result.page_count ?? undefined,
          documentType: this.mapDocType(result.document_type),
        },
      });
      await tx.processingJob.update({
        where: { id: jobId },
        data: {
          status,
          finishedAt: new Date(),
          errorMessage: result.error ?? null,
        },
      });
      await tx.invoiceExtraction.deleteMany({ where: { documentId } });
      await tx.validationIssue.deleteMany({ where: { documentId } });
      await tx.documentChunk.deleteMany({ where: { documentId } });

      const ext = result.extraction;
      if (ext && Object.keys(ext).length > 0) {
        const lineItems = (ext.line_items as Array<Record<string, unknown>>) ?? [];
        await tx.invoiceExtraction.create({
          data: {
            documentId,
            invoiceNumber: (ext.invoice_number as string) ?? null,
            invoiceDate: (ext.invoice_date as string) ?? null,
            supplierName: (ext.supplier_name as string) ?? null,
            customerName: (ext.customer_name as string) ?? null,
            subtotal: ext.subtotal != null ? new Prisma.Decimal(String(ext.subtotal)) : null,
            tax: ext.tax != null ? new Prisma.Decimal(String(ext.tax)) : null,
            total: ext.total != null ? new Prisma.Decimal(String(ext.total)) : null,
            currency: (ext.currency as string) ?? null,
            confidenceJson: (ext.confidence as Prisma.InputJsonValue) ?? undefined,
            rawJson: ext as Prisma.InputJsonValue,
            lineItems: {
              create: lineItems.map((li, idx) => ({
                description: (li.description as string) ?? null,
                quantity: li.quantity != null ? new Prisma.Decimal(String(li.quantity)) : null,
                unitPrice: li.unit_price != null ? new Prisma.Decimal(String(li.unit_price)) : null,
                amount: li.amount != null ? new Prisma.Decimal(String(li.amount)) : null,
                sortOrder: idx,
              })),
            },
          },
        });
      }

      for (const issue of result.validation_issues ?? []) {
        await tx.validationIssue.create({
          data: {
            documentId,
            code: issue.code,
            message: issue.message,
            severity: issue.severity as ValidationSeverity,
            fieldPath: issue.field_path ?? null,
          },
        });
      }

      for (const chunk of result.chunks ?? []) {
        await tx.documentChunk.create({
          data: {
            documentId,
            chunkIndex: chunk.chunk_index,
            content: chunk.content,
          },
        });
      }

      await tx.processingHistory.create({
        data: {
          documentId,
          event: 'PROCESSED',
          details: { status, issueCount: result.validation_issues?.length ?? 0 },
        },
      });
    });

    if (result.embeddings?.length) {
      await this.storeEmbeddings(documentId, result.embeddings);
    }
  }

  private async storeEmbeddings(
    documentId: string,
    embeddings: Array<{ chunk_index: number; embedding: number[] }>,
  ) {
    for (const item of embeddings) {
      const vector = `[${item.embedding.join(',')}]`;
      await this.prisma.$executeRawUnsafe(
        `UPDATE "DocumentChunk" SET embedding = $1::vector WHERE "documentId" = $2 AND "chunkIndex" = $3`,
        vector,
        documentId,
        item.chunk_index,
      );
    }
  }

  async markJobFailed(documentId: string, jobId: string, message: string) {
    await this.prisma.document.update({
      where: { id: documentId },
      data: { status: DocumentStatus.FAILED, errorMessage: message },
    });
    await this.prisma.processingJob.update({
      where: { id: jobId },
      data: {
        status: DocumentStatus.FAILED,
        finishedAt: new Date(),
        errorMessage: message,
      },
    });
    await this.prisma.processingHistory.create({
      data: { documentId, event: 'FAILED', details: { message } },
    });
  }

  async markJobStarted(jobId: string) {
    await this.prisma.processingJob.update({
      where: { id: jobId },
      data: { status: DocumentStatus.PROCESSING, startedAt: new Date() },
    });
  }

  private mapDocType(value: string): DocumentType {
    const upper = value?.toUpperCase();
    if (upper && upper in DocumentType) {
      return DocumentType[upper as keyof typeof DocumentType];
    }
    return DocumentType.UNKNOWN;
  }

  async correctInvoice(documentId: string, dto: CorrectInvoiceDto) {
    const doc = await this.getById(documentId);
    if (!doc.invoice) throw new NotFoundException('No extraction to correct');
    await this.prisma.$transaction(async (tx) => {
      await tx.invoiceExtraction.update({
        where: { documentId },
        data: {
          invoiceNumber: dto.invoiceNumber,
          invoiceDate: dto.invoiceDate,
          supplierName: dto.supplierName,
          customerName: dto.customerName,
          subtotal: dto.subtotal != null ? new Prisma.Decimal(dto.subtotal) : undefined,
          tax: dto.tax != null ? new Prisma.Decimal(dto.tax) : undefined,
          total: dto.total != null ? new Prisma.Decimal(dto.total) : undefined,
          currency: dto.currency,
          manuallyEdited: true,
        },
      });
      if (dto.lineItems) {
        await tx.lineItem.deleteMany({ where: { extractionId: doc.invoice!.id } });
        await tx.lineItem.createMany({
          data: dto.lineItems.map((li, idx) => ({
            extractionId: doc.invoice!.id,
            description: li.description ?? null,
            quantity: li.quantity != null ? new Prisma.Decimal(li.quantity) : null,
            unitPrice: li.unitPrice != null ? new Prisma.Decimal(li.unitPrice) : null,
            amount: li.amount != null ? new Prisma.Decimal(li.amount) : null,
            sortOrder: idx,
          })),
        });
      }
      await tx.processingHistory.create({
        data: { documentId, event: 'MANUAL_CORRECTION', details: dto as Prisma.InputJsonValue },
      });
    });
    return this.getById(documentId);
  }
}