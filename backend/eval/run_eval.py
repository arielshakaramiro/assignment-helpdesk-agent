"""
Evaluasi offline (tanpa API key): akurasi router berbasis aturan dan retrieval TF-IDF.

    python eval/run_eval.py          # menulis eval/results.json
"""

from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))

from app import lexical, router  # noqa: E402


def read(name: str):
    with open(HERE / name, encoding="utf-8") as handle:
        return list(csv.DictReader(handle))


def evaluate() -> dict:
    routing = read("routing.csv")
    misses = []
    for row in routing:
        got = router.detect_intent_by_keyword(row["query"]) or "ambiguous"
        # Kasus ambigu jatuh ke faq bila LLM tidak tersedia.
        final = "faq" if got == "ambiguous" else got
        if final != row["intent"]:
            misses.append({"query": row["query"], "expected": row["intent"], "got": final})

    test = [r for r in read("retrieval.csv") if r["split"] == "test"]
    inside = [r for r in test if r["faq_id"] != "none"]
    outside = [r for r in test if r["faq_id"] == "none"]
    hit1 = hit3 = answered = refused = 0
    retrieval_misses = []
    for row in inside:
        found = lexical.search(row["query"])
        ids = [f["faq_id"] for f in found]
        hit1 += ids[0] == row["faq_id"]
        hit3 += row["faq_id"] in ids
        ok = ids[0] == row["faq_id"] and found[0]["score"] >= lexical.MIN_SCORE
        answered += ok
        if not ok:
            retrieval_misses.append({"query": row["query"], "expected": row["faq_id"],
                                     "got": ids[0], "score": found[0]["score"]})
    for row in outside:
        refused += lexical.search(row["query"])[0]["score"] < lexical.MIN_SCORE

    return {
        "routing": {"total": len(routing), "correct": len(routing) - len(misses), "misses": misses},
        "retrieval": {"in_scope": len(inside), "hit_at_1": hit1, "hit_at_3": hit3,
                      "answered_correctly": answered, "out_of_scope": len(outside),
                      "refused": refused, "misses": retrieval_misses},
        "threshold": lexical.MIN_SCORE,
    }


if __name__ == "__main__":
    results = evaluate()
    (HERE / "results.json").write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(results, ensure_ascii=False, indent=2))
