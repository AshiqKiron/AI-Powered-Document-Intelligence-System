# AI-Powered Document Intelligence System

Automates ingestion of PDFs, images, Excel, and CSV files; extracts invoice fields with LLM/heuristics; validates totals and duplicates; exposes REST APIs and a Next.js review UI.

## Prerequisites

- Node.js 20+
- Python 3.11+
- Docker (PostgreSQL + Redis)
- Optional: [Tesseract OCR](https://github.com/tesseract-ocr/tesseract) installed locally for scanned PDFs/images
- **Groq API key** (recommended) for LLM extraction — see `GROQ_API_KEY` in `backend/.env.example`
- Optional: OpenAI only for **semantic search embeddings** (Groq does not offer embeddings); keyword search works without it

## Quick start

```bash
# Infrastructure
docker compose up -d

# Backend
cd backend
cp .env.example .env
npm install
npx prisma migrate dev --name init
npm run start:dev

# Worker (separate terminal)
cd backend
npm run start:worker

# Python deps (for worker pipeline)
cd ../processing
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Frontend
cd ../frontend
cp .env.local.example .env.local
npm install
npm run dev
```

- API: http://localhost:3001 — Swagger: http://localhost:3001/api/docs  
- UI: http://localhost:5000  
- Default API key: `dev-key-change-me` (header `x-api-key`)

## API highlights

| Method | Path | Description |
|--------|------|-------------|
| POST | `/documents/upload` | Multipart field `files` (up to 20) |
| GET | `/documents` | List with `status`, `page`, `limit` |
| GET | `/documents/:id` | Details, extraction, validation |
| GET | `/documents/:id/status` | Processing status |
| POST | `/documents/:id/reprocess` | Re-queue failed/stale jobs |
| PATCH | `/documents/:id/corrections` | Manual field corrections |
| GET | `/search?q=&mode=keyword\|semantic` | Keyword + vector search |
| POST | `/verification/cross-check` | PDF↔PDF / PDF↔sheet verification |

## Project layout

```
backend/      NestJS API + Prisma + BullMQ worker entrypoint
processing/   Python OCR, parsing, LLM extraction, validation
frontend/     Next.js upload & review UI
docs/         Architecture, schema, prompts, evaluation, Cursor rules
scripts/      Batch evaluation CLI
evaluation/   Sample labeled fixture
```

## Tests

```bash
cd processing && pytest
cd ../backend && npm test
```

## Evaluation

See [docs/EVALUATION.md](docs/EVALUATION.md). Run `scripts/evaluate.py` against your labeled dataset and paste measured metrics into the report.

## Cursor / AI agents

Persistent editor rules live in [`.cursor/rules/`](.cursor/rules/). Human-readable index: [docs/CURSOR_RULES.md](docs/CURSOR_RULES.md).

## Design decisions

- **NestJS + Python**: Node for API/queue ergonomics; Python for mature OCR/spreadsheet tooling and LLM SDK.
- **PostgreSQL + pgvector**: Single store for relational invoice data and semantic chunk retrieval.
- **BullMQ**: Durable background processing with retries for long OCR/LLM jobs.
- **No invented fields**: Extraction prompt and API require `null`/omission when uncertain; validation flags gaps.

## Share with reviewers

See **[docs/SHARING.md](docs/SHARING.md)** — LAN IP, ngrok tunnels, or deploy to Vercel + Railway.

## Submission checklist

- [x] Source repository structure
- [x] README & setup
- [x] Architecture + DB schema docs
- [x] Processing pipelines & APIs
- [x] Automated tests (run locally for results)
- [ ] Recorded walkthrough (you record after local run)
- [ ] Measured evaluation on full labeled dataset