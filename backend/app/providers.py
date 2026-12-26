"""
Penyedia LLM cadangan yang memakai format chat completions ala OpenAI.

Sebuah penyedia aktif hanya jika environment variable-nya terisi.
"""

from __future__ import annotations

import os
from typing import Dict, List, NamedTuple, Optional

import httpx

TIMEOUT = 15.0


class Provider(NamedTuple):
    name: str
    url: str
    key: str
    model: str


# nama: (variabel API key, variabel model, model bawaan, URL)
_SPECS = {
    "groq": ("GROQ_API_KEY", "GROQ_MODEL", "openai/gpt-oss-20b",
             "https://api.groq.com/openai/v1/chat/completions"),
    "openrouter": ("OPENROUTER_API_KEY", "OPENROUTER_MODEL", "openrouter/free",
                   "https://openrouter.ai/api/v1/chat/completions"),
    "cloudflare": ("CLOUDFLARE_API_TOKEN", "CLOUDFLARE_MODEL", "@cf/openai/gpt-oss-20b",
                   "https://api.cloudflare.com/client/v4/accounts/{account}/ai/v1/chat/completions"),
    "mistral": ("MISTRAL_API_KEY", "MISTRAL_MODEL", "mistral-small-latest",
                "https://api.mistral.ai/v1/chat/completions"),
}
DEFAULT_ORDER = "gemini,groq,openrouter,cloudflare,mistral"


def _env(name: str) -> str:
    return os.environ.get(name, "").strip()


def _build(name: str) -> Optional[Provider]:
    key_var, model_var, default_model, url = _SPECS[name]
    key = _env(key_var)
    if not key:
        return None
    if name == "cloudflare":
        account = _env("CLOUDFLARE_ACCOUNT_ID")
        if not account:
            return None
        url = url.format(account=account)
    return Provider(name, url, key, _env(model_var) or default_model)


def order() -> List[str]:
    """Urutan percobaan, dapat diubah lewat LLM_PROVIDERS."""
    names = (_env("LLM_PROVIDERS") or DEFAULT_ORDER).split(",")
    return [n.strip().lower() for n in names if n.strip()]


def configured() -> List[str]:
    """Nama penyedia yang siap dipakai, sesuai urutan percobaan."""
    return [n for n in order()
            if (n == "gemini" and _env("GEMINI_API_KEY")) or (n in _SPECS and _build(n))]


def complete(name: str, prompt: str) -> Dict[str, str]:
    """Satu percobaan ke satu penyedia. Mengangkat exception bila gagal atau jawaban kosong."""
    provider = _build(name)
    if provider is None:
        raise RuntimeError(f"{name} belum dikonfigurasi")
    response = httpx.post(
        provider.url,
        headers={"Authorization": f"Bearer {provider.key}"},
        json={"model": provider.model, "messages": [{"role": "user", "content": prompt}]},
        timeout=TIMEOUT,
    )
    response.raise_for_status()
    body = response.json()
    text = (body["choices"][0]["message"].get("content") or "").strip()
    if not text:
        raise RuntimeError("respons kosong")
    return {"text": text, "provider": name, "model": body.get("model") or provider.model}
