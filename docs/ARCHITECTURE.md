# Architecture

## Overview

The system is a monorepo with three runtime components:

1. **NestJS API** (`backend/`) — REST uploads, status, search, corrections, cross-verification.
2. **BullMQ worker** (`backend/src/worker.ts`) — background OCR / extraction jobs via Python subprocess.
3. **Python processing** (`processing/`) — PDF/image OCR, spreadsheets, LLM extraction, validation, embeddings.
4. **Next.js UI** (`frontend/`) — upload, monitor, review, search.

## Data flow

```mermaid
flowchart LR
  UI[Next.js UI] --> API[NestJS API]
  API --> PG[(PostgreSQL + pgvector)]
  API --> Redis[(Redis)]
  API --> Storage[Local uploads]
  Redis --> Worker[BullMQ Worker]
  Worker --> Python[Python pipeline]
  Python --> OpenAI[OpenAI LLM / Embeddings]
  Worker --> PG
```

## Scalability

- Horizontal scale: multiple worker processes consuming the same BullMQ queue.
- Large PDFs: PyMuPDF page iteration with per-page OCR fallback (memory-bounded per page).
- Idempotent storage: SHA-256 content addressing deduplicates identical files.

## Security

- API key header (`x-api-key`) on all mutating and data endpoints.
- File size limits (50MB per file) and MIME allow-list at upload.
- Secrets only via environment variables (never committed).

## Cross-verification

`POST /verification/cross-check` compares extracted text from two processed documents (PDF↔PDF, PDF↔Excel/CSV) for invoice number and total consistency.