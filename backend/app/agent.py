"""
Versi agent yang mengembalikan jejak eksekusi (trace) untuk UI: rute yang dipilih,
sumber FAQ beserta skornya, tool call, dan latensi tiap langkah.

Endpoint /ask tetap memakai router.handle_query tanpa perubahan kontrak.
"""

from __future__ import annotations

import asyncio
import logging
import os
import time
from typing import Any, Dict, List

from app import lexical, providers, rag, router, tools
from app.llm import LLMError, generate

logger = logging.getLogger(__name__)


def llm_enabled() -> bool:
    return bool(providers.configured())


def _semantic_enabled() -> bool:
    """Embedding hanya tersedia lewat Gemini; penyedia lain memakai pencarian teks."""
    return "gemini" in providers.configured()


def _ms(start: float) -> float:
    return round((time.perf_counter() - start) * 1000, 2)


async def _route(query: str) -> Dict[str, Any]:
    start = time.perf_counter()
    if not query.strip():
        intent, method = router.INTENT_UNKNOWN, "rules"
    else:
        intent, method = router.detect_intent_by_keyword(query), "rules"
        if llm_enabled() and os.environ.get("INTENT_MODE", "hybrid") != "keyword":
            if intent is None or os.environ.get("INTENT_MODE") == "llm":
                try:
                    intent = await asyncio.to_thread(router._classify_with_llm, query)
                    method = "llm"
                except LLMError as exc:
                    logger.warning("Klasifikasi LLM gagal: %s", exc)
        intent = intent or router.INTENT_FAQ
    return {"step": "router", "intent": intent, "method": method, "ms": _ms(start)}


def _public_sources(results: List[Dict]) -> List[Dict]:
    return [{k: r[k] for k in ("faq_id", "category", "question", "score")} for r in results]


async def _faq(query: str, trace: List[Dict]) -> Dict[str, str]:
    results = None
    if _semantic_enabled():
        try:
            start = time.perf_counter()
            results = await asyncio.to_thread(rag.semantic_search, query)
            trace.append({"step": "retrieval", "method": "faiss", "ms": _ms(start),
                          "sources": _public_sources(results)})
        except LLMError as exc:
            logger.warning("Embedding gagal, memakai pencarian teks: %s", exc)

    relevant = True
    if results is None:
        start = time.perf_counter()
        results = lexical.search(query)
        trace.append({"step": "retrieval", "method": "tfidf", "ms": _ms(start),
                      "sources": _public_sources(results), "threshold": lexical.MIN_SCORE})
        relevant = bool(results) and results[0]["score"] >= lexical.MIN_SCORE
    if not results or not relevant:
        mode = "llm" if llm_enabled() else "offline"
        return {"mode": mode, "answer": rag.NO_ANSWER_MESSAGE, "status": "no_answer"}

    if llm_enabled():
        try:
            start = time.perf_counter()
            reply = await asyncio.to_thread(generate, rag.build_prompt(query, results))
            trace.append({"step": "generation", "provider": reply["provider"],
                          "model": reply["model"], "ms": _ms(start)})
            return {"mode": "llm", "answer": reply["text"],
                    "status": "no_answer" if rag.NO_ANSWER_MESSAGE in reply["text"] else "success"}
        except LLMError as exc:
            logger.warning("LLM gagal, memakai jawaban FAQ langsung: %s", exc)
            # Jawaban apa adanya hanya aman bila pencarian teks cukup yakin.
            results = lexical.search(query)
            if not results or results[0]["score"] < lexical.MIN_SCORE:
                return {"mode": "fallback", "answer": rag.NO_ANSWER_MESSAGE, "status": "no_answer"}
            return {"mode": "fallback", "answer": results[0]["answer"], "status": "success"}

    return {"mode": "offline", "answer": results[0]["answer"], "status": "success"}


async def run(query: str) -> Dict[str, Any]:
    total = time.perf_counter()
    routed = await _route(query)
    intent = routed["intent"]
    trace: List[Dict] = [routed]
    mode = "llm" if llm_enabled() else "offline"

    if intent == router.INTENT_TICKET:
        start = time.perf_counter()
        ticket_id = router.extract_ticket_id(query)
        ticket = tools.lookup_ticket(ticket_id) if ticket_id else None
        trace.append({"step": "tool", "name": "get_ticket_status",
                      "args": {"ticket_id": ticket_id}, "result": ticket, "ms": _ms(start)})
        if ticket_id is None:
            status = "error"
            answer = "Sertakan ID tiket dengan format TICKET-XXXX, contoh: TICKET-0005."
        else:
            status = "success" if ticket else "not_found"
            answer = tools.get_ticket_status(ticket_id)
    elif intent == router.INTENT_FAQ:
        result = await _faq(query, trace)
        status, answer, mode = result["status"], result["answer"], result["mode"]
    else:
        status = "error"
        answer = ("Saya belum memahami permintaan itu. Tanyakan kebijakan IT atau HR, "
                  "atau sertakan ID tiket (TICKET-XXXX).")

    return {"status": status, "intent": intent, "answer": answer, "mode": mode,
            "trace": trace, "ms": _ms(total)}
