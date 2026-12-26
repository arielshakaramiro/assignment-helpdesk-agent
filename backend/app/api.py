"""Endpoint /api/* yang dipakai antarmuka web."""

from __future__ import annotations

import json
import time
from collections import defaultdict, deque
from pathlib import Path

import pandas as pd
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from app import agent, providers, rag, tools

router = APIRouter(prefix="/api")

EVAL_RESULTS_PATH = Path(__file__).resolve().parent.parent / "eval" / "results.json"

# Batas per IP per instance. Cukup untuk menahan pemakaian kuota yang tidak sengaja,
# bukan pengganti rate limit di tingkat platform.
RATE_LIMIT, RATE_WINDOW = 20, 60.0
_hits: dict[str, deque] = defaultdict(deque)


class ChatRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)


def check_rate(request: Request) -> None:
    ip = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    ip = ip or (request.client.host if request.client else "unknown")
    now = time.monotonic()
    if len(_hits) > 1000:
        _hits.clear()
    window = _hits[ip]
    while window and now - window[0] > RATE_WINDOW:
        window.popleft()
    if len(window) >= RATE_LIMIT:
        raise HTTPException(status_code=429, detail="Too many requests. Wait a minute, then try again.")
    window.append(now)


@router.post("/chat")
async def chat(body: ChatRequest, request: Request):
    check_rate(request)
    return await agent.run(body.query)


@router.get("/health")
async def health():
    return {"status": "ok", "llm": agent.llm_enabled(), "providers": providers.configured()}


@router.get("/tickets")
async def tickets():
    return tools._load_tickets().to_dict("records")


@router.get("/kb")
async def knowledge_base():
    return pd.read_csv(rag.KNOWLEDGE_BASE_PATH, dtype=str).fillna("").to_dict("records")


@router.get("/eval")
async def evaluation():
    if not EVAL_RESULTS_PATH.exists():
        raise HTTPException(status_code=404, detail="Evaluation has not been run.")
    return json.loads(EVAL_RESULTS_PATH.read_text(encoding="utf-8"))
