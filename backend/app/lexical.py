"""
Pencarian FAQ tanpa API key: TF-IDF atas kata dan 4-gram karakter, skor cosine.

Dipakai saat GEMINI_API_KEY tidak diset atau layanan Gemini gagal, supaya demo
tetap bisa dipakai. 4-gram karakter membantu untuk imbuhan bahasa Indonesia
(mis. "mengajukan" vs "pengajuan").
"""

from __future__ import annotations

import math
import re
from collections import Counter
from functools import lru_cache
from typing import Dict, List

import pandas as pd

from app.rag import KNOWLEDGE_BASE_PATH

STOPWORDS = frozenset(
    "apa apakah bagaimana gimana cara saya aku kami kita yang dan atau di ke dari untuk dengan "
    "jika kalau bisa boleh ada adalah itu ini perusahaan karyawan kantor mau ingin tolong dong "
    "ya kah nya pada dalam oleh sebagai akan sudah tidak berapa kenapa mengapa kapan siapa mana".split()
)

# Skor cosine minimum agar sebuah FAQ dianggap menjawab. Dikalibrasi pada split "dev"
# di eval/retrieval.csv (lihat eval/run_eval.py).
MIN_SCORE = 0.11


def _features(text: str) -> List[str]:
    words = [w for w in re.findall(r"[a-z0-9]+", text.lower()) if w not in STOPWORDS]
    grams = [f"#{w[i:i + 4]}" for w in words if len(w) > 4 for i in range(len(w) - 3)]
    return words + grams


def _vector(features: List[str], idf: Dict[str, float], default_idf: float) -> Dict[str, float]:
    vec = {f: (1 + math.log(n)) * idf.get(f, default_idf) for f, n in Counter(features).items()}
    norm = math.sqrt(sum(v * v for v in vec.values())) or 1.0
    return {f: v / norm for f, v in vec.items()}


@lru_cache(maxsize=1)
def _index():
    rows = pd.read_csv(KNOWLEDGE_BASE_PATH, dtype=str).fillna("").to_dict("records")
    # Pertanyaan diberi bobot dua kali dibanding jawaban.
    docs = [_features(f"{r['question']} {r['question']} {r['answer']} {r['category']}") for r in rows]
    df = Counter(f for d in docs for f in set(d))
    idf = {f: math.log((1 + len(docs)) / (1 + n)) + 1 for f, n in df.items()}
    default_idf = math.log(1 + len(docs)) + 1
    return rows, [_vector(d, idf, default_idf) for d in docs], idf, default_idf


def search(query: str, top_k: int = 3) -> List[Dict]:
    rows, vectors, idf, default_idf = _index()
    q = _vector(_features(query), idf, default_idf)
    scored = [(sum(w * vec.get(f, 0.0) for f, w in q.items()), i) for i, vec in enumerate(vectors)]
    scored.sort(key=lambda pair: (-pair[0], pair[1]))
    return [{**rows[i], "score": round(score, 4)} for score, i in scored[:top_k]]
