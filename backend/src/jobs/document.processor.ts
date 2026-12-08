import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { DocumentStatus } from '@prisma/client';
import { DocumentsService } from '../documents/documents.service';
import { StorageService } from '../documents/storage.service';
import { PrismaService } from '../prisma/prisma.service';
import { DOCUMENT_QUEUE } from './job.constants';
import { ProcessingRunnerService } from './processing-runner.service';

interface ProcessPayload {
  documentId: string;
  jobId: string;
}

@Processor(DOCUMENT_QUEUE)
export class DocumentProcessor extends WorkerHost {
  private readonly logger = new Logger(DocumentProcessor.name);

  constructor(
    private readonly documents: DocumentsService,
    private readonly storage: StorageService,
    private readonly runner: ProcessingRunnerService,
    private readonly prisma: PrismaService,
  ) {
    super();
  }

  async process(job: Job<ProcessPayload>): Promise<void> {
    const { documentId, jobId } = job.data;
    this.logger.log(`Processing document ${documentId}`);
    await this.documents.markJobStarted(jobId);
    await this.prisma.document.update({
      where: { id: documentId },
      data: { status: DocumentStatus.PROCESSING },
    });
    const doc = await this.prisma.document.findUnique({ where: { id: documentId } });
    if (!doc) {
      throw new Error('Document not found');
    }
    const filePath = this.storage.resolvePath(doc.storagePath);
    try {
      const result = await this.runner.run(documentId, filePath, doc.mimeType);
      await this.documents.applyPipelineResult(documentId, jobId, result);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await this.documents.markJobFailed(documentId, jobId, message);
      throw err;
    }
  }
}