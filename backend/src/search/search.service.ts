import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async keywordSearch(q: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const pattern = `%${q}%`;
    const items = await this.prisma.$queryRaw<
      Array<{ id: string; originalName: string; rank: number }>
    >(Prisma.sql`
      SELECT d.id, d."originalName",
        ts_rank(
          to_tsvector('english', coalesce(d."extractedText", '') || ' ' || coalesce(i."invoiceNumber", '') || ' ' || coalesce(i."supplierName", '')),
          plainto_tsquery('english', ${q})
        ) AS rank
      FROM "Document" d
      LEFT JOIN "InvoiceExtraction" i ON i."documentId" = d.id
      WHERE d."extractedText" ILIKE ${pattern}
         OR i."invoiceNumber" ILIKE ${pattern}
         OR i."supplierName" ILIKE ${pattern}
         OR i."customerName" ILIKE ${pattern}
         OR to_tsvector('english', coalesce(d."extractedText", '')) @@ plainto_tsquery('english', ${q})
      ORDER BY rank DESC NULLS LAST, d."createdAt" DESC
      LIMIT ${limit} OFFSET ${skip}
    `);
    return { items, query: q, page, limit };
  }

  async semanticSearch(q: string, page = 1, limit = 10) {
    const apiKey = process.env.EMBEDDING_API_KEY ?? process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return {
        items: [],
        query: q,
        warning:
          'Semantic search needs embeddings (Groq does not provide them). Set EMBEDDING_API_KEY or OPENAI_API_KEY, or use mode=keyword.',
      };
    }
    const embedding = await this.embedQuery(q, apiKey);
    const vector = `[${embedding.join(',')}]`;
    const skip = (page - 1) * limit;
    const rows = await this.prisma.$queryRaw<
      Array<{ documentId: string; chunkIndex: number; content: string; distance: number }>
    >(Prisma.sql`
      SELECT c."documentId", c."chunkIndex", c.content,
        (c.embedding <=> ${vector}::vector) AS distance
      FROM "DocumentChunk" c
      WHERE c.embedding IS NOT NULL
      ORDER BY distance ASC
      LIMIT ${limit} OFFSET ${skip}
    `);
    return { items: rows, query: q, page, limit };
  }

  private async embedQuery(text: string, apiKey: string): Promise<number[]> {
    const model = process.env.EMBEDDING_MODEL ?? 'text-embedding-3-small';
    const base = process.env.EMBEDDING_BASE_URL ?? 'https://api.openai.com/v1';
    const res = await fetch(`${base.replace(/\/$/, '')}/embeddings`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ model, input: text }),
    });
    if (!res.ok) {
      throw new Error(`Embedding failed: ${await res.text()}`);
    }
    const data = (await res.json()) as { data: Array<{ embedding: number[] }> };
    return data.data[0].embedding;
  }
}