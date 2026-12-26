# Helpdesk Agent

An internal IT helpdesk assistant with two routes behind one question box: policy questions are answered from an FAQ knowledge base (RAG), and ticket questions go to a lookup tool. The web app shows the route taken, the FAQ entries retrieved with their scores, the tool call and the latency of each step. Separate pages list the mock tickets, the knowledge base and the evaluation results.

![Policy question routed to FAQ search](docs/console-faq.png)

![Ticket question routed to the lookup tool](docs/console-ticket.png)

## How it works

```mermaid
flowchart LR
    Q[Question] --> R{Router<br/>rules, then Gemini if ambiguous}
    R -- policy --> S[FAQ search<br/>FAISS or TF-IDF]
    S --> G[Grounded answer or refusal]
    R -- ticket --> T[get_ticket_status]
    R -- unclear --> U[Ask for detail]
```

The demo runs with or without a model:

| Mode | When | Retrieval | Answer |
| :-- | :-- | :-- | :-- |
| Gemini | `GEMINI_API_KEY` is set | `gemini-embedding-001` + FAISS | Generated from the retrieved entries only |
| Text search | No key | TF-IDF over words and character 4-grams | The matched FAQ answer, verbatim |
| Fallback | Key set, Gemini fails | Same as text search | Same as text search |

Ticket status is always an exact lookup, never generated. FAQ and ticket data are in Indonesian and fictional.

## Evaluation

Keyword router and text search only, on a small hand-written set (`backend/eval/`). The refusal threshold was chosen on the `dev` rows; the retrieval numbers come from the `test` rows.

| Measure | Result |
| :-- | :-- |
| Questions routed correctly (rules only) | 17 / 20 |
| Right FAQ ranked first | 17 / 23 |
| Right FAQ in top three | 22 / 23 |
| Off-topic questions refused | 3 / 5 |

The three routing misses are ticket requests phrased without "status" plus a recognisable ticket word, for example "tiketku kok belum kelar". The Gemini path has not been measured on this set. An earlier end-to-end run of seven scenarios against Gemini is in [`backend/tests/results.md`](backend/tests/results.md).

```bash
cd backend && python eval/run_eval.py
```

## Run locally

```bash
# API, http://localhost:8000
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env          # optional: add GEMINI_API_KEY
uvicorn app.main:app --reload

# Web, http://localhost:3000 (second terminal)
cd frontend
npm ci
npm run dev
```

Docker (API only):

```bash
cd backend
docker build -t helpdesk-agent .
docker run --rm -p 8000:8000 --env-file .env helpdesk-agent
```

## Deploy to Vercel

The repository is one Vercel project with two [services](https://vercel.com/docs/services), defined in `vercel.json`.

1. Import the repository in Vercel and keep the root directory as the repository root.
2. Optionally add `GEMINI_API_KEY` under Environment Variables. Without it the site runs in text search mode.
3. Deploy.

## API

| Endpoint | Purpose |
| :-- | :-- |
| `POST /ask` | `{"query"}` in, `{"status", "intent", "data"}` out |
| `POST /api/chat` | Same agent, with `answer`, `mode`, `trace` and timings |
| `GET /api/tickets`, `GET /api/kb`, `GET /api/eval` | Data shown in the web app |
| `GET /health`, `GET /api/health` | Service status |

Other settings (models, `INTENT_MODE`, `TOP_K`, `RAG_MIN_SCORE`) are listed in [`backend/.env.example`](backend/.env.example).

## Limits

- No authentication. Anyone who knows a ticket ID can read it, which is acceptable only because the data is fictional.
- One question per request, with no conversation memory. Only the first ticket ID in a message is used.
- The rate limit (20 requests a minute per IP) is kept in memory per server instance. Set a platform rate limit before using a paid key on a public URL.
- Text search matches wording, not meaning, so paraphrases can rank the wrong entry.
- In Gemini mode the index is built again on each cold start.

## Stack

Python, FastAPI, FAISS, Gemini API, Next.js, TypeScript, Docker, GitHub Actions.
