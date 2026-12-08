# Cursor rules for this repository

Cursor loads persistent guidance from `.cursor/rules/*.mdc`. This doc summarizes those rules for humans and for agents auditing the project.

## Rule files

| File | When it applies | Purpose |
|------|-----------------|--------|
| [`.cursor/rules/project-core.mdc`](../.cursor/rules/project-core.mdc) | Always | Monorepo layout, ports, secrets, extraction ethics, test expectations |
| [`.cursor/rules/backend-nestjs.mdc`](../.cursor/rules/backend-nestjs.mdc) | `backend/**` | NestJS modules, Prisma, BullMQ worker ↔ Python contract |
| [`.cursor/rules/processing-python.mdc`](../.cursor/rules/processing-python.mdc) | `processing/**` | OCR/readers, LLM extraction, validation, pytest |
| [`.cursor/rules/frontend-nextjs.mdc`](../.cursor/rules/frontend-nextjs.mdc) | `frontend/**` | Next.js App Router, API env, review UI |

## Quick reference

- **API**: http://localhost:3001 — Swagger `/api/docs` — header `x-api-key`
- **UI**: http://localhost:5000
- **Worker**: `cd backend && npm run start:worker` (requires Redis + Python venv)
- **Docs**: [ARCHITECTURE.md](./ARCHITECTURE.md), [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md), [AI_PROMPTS.md](./AI_PROMPTS.md)

## Editing rules

1. Add or change `.mdc` files under `.cursor/rules/` (YAML frontmatter + markdown body).
2. Keep each rule focused and under ~50 lines when possible.
3. Update this index table when adding new rule files.
4. Set `alwaysApply: true` only for repo-wide constraints; use `globs` for stack-specific rules.

## Assignment alignment

Agents should preserve: no fabricated extraction values, validation before “completed” status, cross-verification APIs, and measurable evaluation via `scripts/evaluate.py` (see [EVALUATION.md](./EVALUATION.md)).