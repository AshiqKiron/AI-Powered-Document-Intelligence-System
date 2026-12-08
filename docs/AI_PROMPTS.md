# AI prompts and disclosure

## Extraction system prompt (OpenAI)

Used in `processing/processing/extract/llm_extractor.py` (via **Groq** or OpenAI OpenAI-compatible chat API):

> Extract invoice fields from document text. Never invent values. Use null for unknown fields. Return JSON with keys: invoice_number, invoice_date, supplier_name, customer_name, subtotal, tax, total, currency, line_items (array of description, quantity, unit_price, amount), confidence (per-field 0-1).

User message contains truncated document text (up to 120k characters).

## Embeddings

`text-embedding-3-small` (configurable via `EMBEDDING_MODEL`) embeds document chunks for semantic search.

## Heuristic fallback

When no `GROQ_API_KEY` / `OPENAI_API_KEY` is set, regex-based heuristics populate fields where possible without fabricating missing values.

## Groq configuration

```env
LLM_PROVIDER=groq
GROQ_API_KEY=...
GROQ_MODEL=llama-3.3-70b-versatile
```

Base URL: `https://api.groq.com/openai/v1` (OpenAI-compatible SDK).

## AI-assisted development disclosure

Project scaffolding, API design, Python pipelines, UI, tests, and documentation were produced with Cursor Agent assistance. All code was reviewed for structure and assignment alignment; runtime metrics must be measured on your labeled dataset using `scripts/evaluate.py`.