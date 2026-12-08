# Let reviewers see the frontend

Reviewers need two URLs: the **web UI** and a reachable **API**. The browser talks to the API using `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_API_KEY`.

## Option A — Same Wi‑Fi / office network (fastest)

1. Start stack locally (Postgres, Redis, API, worker, frontend).
2. In `backend/.env`, set:
   ```env
   CORS_ORIGIN=http://localhost:5000,http://YOUR_LAN_IP:5000
   ```
3. Run API listening on all interfaces:
   ```bash
   cd backend && HOST=0.0.0.0 npm run start:dev
   ```
4. Run frontend:
   ```bash
   cd frontend && npm run dev:public
   ```
5. Share with reviewers: `http://YOUR_LAN_IP:5000`  
   Also give them the API key from `API_KEYS` (same value as `NEXT_PUBLIC_API_KEY` in frontend).

Find your LAN IP: `ipconfig getifaddr en0` (macOS Wi‑Fi).

## Option B — Public link with a tunnel (best for remote reviewers)

Keep API + UI on localhost, expose both tunnels:

```bash
# Terminal 1 — API
npx ngrok http 3001

# Terminal 2 — UI
npx ngrok http 5000
```

Then set:

**`frontend/.env.local`**
```env
NEXT_PUBLIC_API_URL=https://<your-api-ngrok-url>
NEXT_PUBLIC_API_KEY=<same as backend API_KEYS>
```

**`backend/.env`**
```env
CORS_ORIGIN=https://<your-ui-ngrok-url>
```

Restart frontend after changing env. Share only the **UI ngrok URL**; the API key can be embedded in `.env.local` for a demo (use a throwaway key, not production secrets).

Alternatives: [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/), [localtunnel](https://localtunnel.github.io/www/).

## Option C — Deploy (submission / portfolio)

| Piece | Suggestion |
|-------|------------|
| Frontend | [Vercel](https://vercel.com) — set `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_API_KEY` |
| API + worker | [Railway](https://railway.app) / Render — two services: `node dist/main` and `node dist/worker` |
| Postgres + Redis | Railway / Upstash / managed add-ons |

Set `CORS_ORIGIN` to your Vercel domain.

## Groq API key (extraction)

In `backend/.env` (worker inherits env when processing):

```env
LLM_PROVIDER=groq
GROQ_API_KEY=gsk_...
GROQ_MODEL=llama-3.3-70b-versatile
```

Do **not** commit real keys. Keyword search works without any LLM key; Groq powers **structured invoice extraction** after OCR/text is loaded.

## Quick demo checklist for evaluators

1. Open UI → upload a PDF or CSV  
2. Wait until status is `COMPLETED` or `NEEDS_REVIEW`  
3. Open document → check extracted fields and validation issues  
4. Use search box (keyword mode)  
5. Swagger (optional): `http://<api-host>:3001/api/docs`