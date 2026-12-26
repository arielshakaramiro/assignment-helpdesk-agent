<div align="center">

<img src="docs/readme/header.svg" width="100%" alt="Helpdesk Agent: ask, then see how it decided">

<p>
  <a href="https://cdn.jsdelivr.net/gh/arielshakaramiro/assignment-helpdesk-agent@main/docs/video/helpdesk-agent-demo.mp4"><img src="docs/readme/button-demo.svg" height="48" alt="Watch the demo (0:46)"></a>&nbsp;&nbsp;
  <a href="https://helpdesk-agent-eosin.vercel.app"><img src="docs/readme/button-live.svg" height="48" alt="Open the live app"></a>
</p>

[![CI](https://github.com/arielshakaramiro/assignment-helpdesk-agent/actions/workflows/ci.yml/badge.svg)](https://github.com/arielshakaramiro/assignment-helpdesk-agent/actions/workflows/ci.yml)
[![FastAPI](https://img.shields.io/badge/FastAPI-0b2b30?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-0b2b30?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![FAISS](https://img.shields.io/badge/FAISS-0b2b30?logo=meta&logoColor=white)](https://github.com/facebookresearch/faiss)
[![Docker](https://img.shields.io/badge/Docker-0b2b30?logo=docker&logoColor=white)](backend/Dockerfile)

</div>

<br>

<a href="https://cdn.jsdelivr.net/gh/arielshakaramiro/assignment-helpdesk-agent@main/docs/video/helpdesk-agent-demo.mp4"><img src="docs/readme/demo-loop.webp" width="100%" alt="Animated preview: a policy question, a ticket lookup and the other pages of the app"></a>

<p align="center"><sub>Silent preview. Click it, or the demo button, to watch with sound.</sub></p>

An internal IT helpdesk assistant with two routes behind one question box. Policy questions are answered from an FAQ knowledge base (retrieval-augmented generation), and ticket questions go to a lookup tool. The web app shows the route taken, what was retrieved, the tool call and the latency of each step.

## What you can do

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/readme/card-route.jpg" alt="Decision path ending in FAQ search">
<h3>Ask a policy question</h3>
Answered from the FAQ entries retrieved, with each entry and its score on screen.
</td>
<td width="50%" valign="top">
<img src="docs/readme/card-ticket.jpg" alt="Decision path ending in ticket lookup">
<h3>Check a ticket</h3>
The ID goes to a lookup tool. The status is read from the record, never written by a model.
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="docs/readme/card-refuse.jpg" alt="An off-topic question being declined">
<h3>Ask something off topic</h3>
When the knowledge base has no answer, it says so and points to IT or HR.
</td>
<td width="50%" valign="top">
<img src="docs/readme/card-languages.jpg" alt="The overview page in Indonesian">
<h3>Switch the language</h3>
The interface is in English and Indonesian. The FAQ and tickets are Indonesian.
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="docs/readme/card-eval.jpg" alt="Evaluation page">
<h3>Check the numbers</h3>
Routing, retrieval and refusal results, including the questions it got wrong.
</td>
<td width="50%" valign="top">
<img src="docs/readme/card-kb.jpg" alt="Knowledge base page">
<h3>Read the sources</h3>
Browse every FAQ entry the agent is allowed to answer from.
</td>
</tr>
</table>

## How it works

```mermaid
flowchart LR
    Q[Question] --> R{Router<br/>rules, then a model if ambiguous}
    R -- policy --> S[FAQ search<br/>FAISS or TF-IDF]
    S --> G[Grounded answer or refusal]
    R -- ticket --> T[get_ticket_status]
    R -- unclear --> U[Ask for detail]
```

## Models and fallbacks

The demo runs with or without a model:

| Mode | When | Retrieval | Answer |
| :-- | :-- | :-- | :-- |
| Model, with Gemini | `GEMINI_API_KEY` is set | `gemini-embedding-001` + FAISS | Generated from the retrieved entries only |
| Model, without Gemini | Only other provider keys are set | TF-IDF over words and character 4-grams | Generated from the retrieved entries only |
| Text search | No key | TF-IDF over words and character 4-grams | The matched FAQ answer, verbatim |
| Fallback | Every configured provider fails | Unchanged | The closest FAQ answer by text search, verbatim |

Providers are tried in the order of `LLM_PROVIDERS` until one answers. Set any of them:

| Provider | Environment variables | Default model |
| :-- | :-- | :-- |
| Gemini | `GEMINI_API_KEY` | `gemini-3.6-flash` |
| Groq | `GROQ_API_KEY` | `openai/gpt-oss-20b` |
| OpenRouter | `OPENROUTER_API_KEY` | `openrouter/free` |
| Cloudflare Workers AI | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | `@cf/openai/gpt-oss-20b` |
| Mistral | `MISTRAL_API_KEY` | `mistral-small-latest` |

Each default can be replaced with `GROQ_MODEL`, `OPENROUTER_MODEL`, `CLOUDFLARE_MODEL` or `MISTRAL_MODEL`.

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
cp .env.example .env          # optional: add LLM API keys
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
2. Optionally add one or more of the provider variables above under Environment Variables. Without any of them the site runs in text search mode.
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
- With a Gemini key the index is built on the first FAQ question of each new instance, and counts against the embedding quota.

## Stack

Python, FastAPI, FAISS, Gemini API, Next.js, TypeScript, Docker, GitHub Actions.

## Author

[Muhammad Ariel Shakaramiro](https://github.com/arielshakaramiro)
