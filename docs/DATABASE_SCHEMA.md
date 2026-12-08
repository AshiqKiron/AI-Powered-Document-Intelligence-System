# Database schema

PostgreSQL with **pgvector** for semantic chunk search.

## Entities

| Table | Purpose |
|-------|---------|
| `Document` | File metadata, status, checksum, extracted text |
| `ProcessingJob` | BullMQ job linkage, attempts, timings |
| `InvoiceExtraction` | Structured invoice header fields + raw JSON |
| `LineItem` | Normalized line items |
| `ValidationIssue` | Missing fields, math errors, duplicates |
| `DocumentChunk` | Text chunks + optional `vector(1536)` embedding |
| `ProcessingHistory` | Audit trail (upload, process, corrections) |

See `backend/prisma/schema.prisma` for field-level definitions.

## Indexes

- `Document(status)`, `Document(checksum)`, `Document(createdAt)`
- `InvoiceExtraction(invoiceNumber)`
- Full-text and `ILIKE` search composed in `SearchService`