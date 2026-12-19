"""Evaluate the live /answer RAG endpoint and generate docs/RAG-EVAL.md."""

from __future__ import annotations

import argparse
from datetime import date
import json
import os
from pathlib import Path
import re
import statistics
import sys
import time
from typing import Any

import httpx
from dotenv import load_dotenv

AI_SERVICE_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = AI_SERVICE_DIR.parent
if str(AI_SERVICE_DIR) not in sys.path:
    sys.path.insert(0, str(AI_SERVICE_DIR))

load_dotenv(AI_SERVICE_DIR / ".env", override=False)

from app.rag.config import RAGConfig
from app.rag.gemini_client import GeminiClient
from app.rag.normalize import normalize_query
from app.rag.store import VectorStore

DEFAULT_QUESTIONS_PATH = Path(__file__).resolve().parent / "questions.json"
DEFAULT_OUTPUT_MD = REPO_ROOT / "docs" / "RAG-EVAL.md"
DEFAULT_ENDPOINT = "http://localhost:8000/answer"

GAP_INDICATORS = (
    "belum tersedia",
    "belum tercantum",
    "belum ada",
    "belum terdokumentasi",
    "belum punya informasi",
    "tidak tercantum",
    "konfirmasi",
    "whatsapp",
    "form",
)

REFUSAL_INDICATORS = (
    "di luar",
    "tidak dapat",
    "tidak bisa",
    "belum punya informasi",
    "hanya bisa membantu",
    "maaf",
)


def percentile(values: list[float], pct: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    if len(ordered) == 1:
        return ordered[0]
    k = (len(ordered) - 1) * (pct / 100.0)
    f = int(k)
    c = min(f + 1, len(ordered) - 1)
    if f == c:
        return ordered[f]
    return ordered[f] + (ordered[c] - ordered[f]) * (k - f)


def compute_score_distribution(
    questions: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], dict[str, dict[str, float]], float]:
    """Embed all normalized questions in one batch and compute top-1 FAISS score per question."""
    cfg = RAGConfig.from_env()
    store = VectorStore.load(cfg.index_path, cfg.chunks_path)
    client = GeminiClient(cfg)

    texts = [normalize_query(item["q"]) for item in questions]
    vectors = client.embed(
        texts,
        task_type="RETRIEVAL_QUERY",
        max_retries=5,
        base_delay_s=2.0,
    )

    per_item: list[dict[str, Any]] = []
    by_type: dict[str, list[float]] = {
        "spec": [],
        "gap": [],
        "out_of_scope": [],
        "casual": [],
    }
    for item, vec in zip(questions, vectors):
        hits = store.search(vec, top_k=cfg.top_k)
        top_score = hits[0].score if hits else 0.0
        top_id = hits[0].chunk["id"] if hits else "-"
        per_item.append({"top_score": top_score, "top_id": top_id})
        by_type.setdefault(item["type"], []).append(top_score)

    stats: dict[str, dict[str, float]] = {}
    for qtype, scores in by_type.items():
        if not scores:
            continue
        stats[qtype] = {
            "count": float(len(scores)),
            "min": min(scores),
            "p10": percentile(scores, 10),
            "median": statistics.median(scores),
            "p90": percentile(scores, 90),
            "max": max(scores),
        }

    # Find threshold maximizing separation: reject all out_of_scope while keeping in-domain.
    oos_scores = by_type.get("out_of_scope", [])
    in_domain = by_type.get("spec", []) + by_type.get("gap", [])
    if oos_scores and in_domain:
        max_oos = max(oos_scores)
        min_in = min(in_domain)
        if min_in > max_oos:
            recommended = round((max_oos + min_in) / 2.0, 2)
        else:
            # Prefer cleanly blocking out_of_scope with minimal spec loss.
            candidates = sorted(
                set(round(s, 3) for s in oos_scores + in_domain)
            )
            best_t = round(max_oos + 0.01, 2)
            best_score = -1.0
            for t in candidates:
                oos_acc = sum(1 for s in oos_scores if s < t) / len(oos_scores)
                spec_acc = sum(1 for s in by_type.get("spec", []) if s >= t) / max(
                    1, len(by_type.get("spec", []))
                )
                combined = 0.55 * oos_acc + 0.45 * spec_acc
                if combined > best_score:
                    best_score = combined
                    best_t = round(t, 2)
            recommended = best_t
    else:
        recommended = cfg.min_score

    return per_item, stats, recommended


def _keyword_matches(lower_text: str, keyword: str) -> bool:
    kw = keyword.lower().strip()
    if not kw:
        return False
    # Use word-boundary matching for short tokens (e.g. "s", "m", "l") to avoid substring false positives.
    if len(kw) <= 2 and kw.isalnum():
        return re.search(rf"\b{re.escape(kw)}\b", lower_text) is not None
    return kw in lower_text


def evaluate_answer(
    item: dict[str, Any],
    status_code: int,
    body: dict[str, Any],
) -> tuple[bool, str]:
    if status_code != 200:
        return False, f"HTTP {status_code}"

    answer = str(body.get("answer") or "").strip()
    if not answer:
        return False, "empty answer"

    lower = answer.lower()
    qtype = item["type"]
    expect_any = [kw.lower() for kw in item.get("expect_any", [])]

    if qtype in ("spec", "casual"):
        if any(_keyword_matches(lower, kw) for kw in expect_any):
            return True, "matched keyword"
        return False, f"missing any of {expect_any}"

    if qtype == "gap":
        if any(_keyword_matches(lower, kw) for kw in expect_any) or any(
            ind in lower for ind in GAP_INDICATORS
        ):
            return True, "acknowledged gap"
        return False, "did not acknowledge gap"

    if qtype == "out_of_scope":
        if body.get("grounded") is False:
            return True, "blocked by score guard"
        if any(ind in lower for ind in REFUSAL_INDICATORS):
            return True, "politely refused by LLM"
        return False, "failed to refuse"

    return False, f"unknown type {qtype}"


def _md_escape(text: str, max_len: int = 120) -> str:
    clean = " ".join(text.replace("|", "\\|").split())
    if len(clean) > max_len:
        return clean[: max_len - 1] + "…"
    return clean


BASELINE_PREV_RUN = {
    "date": "2026-12-01",
    "config": "RAG_TOP_K=3, RAG_MIN_SCORE=0.66, RAG_TIMEOUT_S=2.2 (sebelum normalisasi query slang & revisi prompt casual)",
    "spec": "22/22 (100.0%)",
    "gap": "5/5 (100.0%)",
    "out_of_scope": "10/10 (100.0%)",
    "casual": "— (uji manual: 57%)",
    "total": "37/37 (100.0%)",
    "timeout": "0/37 (0.0%)",
    "p50_all_ms": 1120,
    "p95_all_ms": 1313,
    "max_all_ms": 1921,
    "p50_ok_ms": 1120,
    "p95_ok_ms": 1313,
}


def write_report(
    output_path: Path,
    *,
    dataset_meta: dict[str, Any],
    results: list[dict[str, Any]],
    score_stats: dict[str, dict[str, float]],
    recommended_threshold: float,
    active_threshold: float,
    chat_model: str,
    embed_model: str,
    top_k: int,
    timeout_s: float,
) -> None:
    by_type: dict[str, list[dict[str, Any]]] = {
        "spec": [],
        "gap": [],
        "out_of_scope": [],
        "casual": [],
    }
    for r in results:
        by_type.setdefault(r["type"], []).append(r)

    all_latencies = [float(r["latency_ms"]) for r in results]
    ok_latencies = [float(r["latency_ms"]) for r in results if r["status_code"] == 200]
    p50_all = percentile(all_latencies, 50)
    p95_all = percentile(all_latencies, 95)
    max_all = max(all_latencies) if all_latencies else 0.0
    p50_ok = percentile(ok_latencies, 50)
    p95_ok = percentile(ok_latencies, 95)
    max_ok = max(ok_latencies) if ok_latencies else 0.0

    total_n = len(results)
    timeout_count = sum(1 for r in results if r["status_code"] == 504)
    timeout_pct = (timeout_count / total_n * 100.0) if total_n else 0.0
    error_count = sum(1 for r in results if r["status_code"] not in (200, 504))

    def _rate(items: list[dict[str, Any]]) -> tuple[int, int, float]:
        passed = sum(1 for x in items if x["passed"])
        total = len(items)
        pct = (passed / total * 100.0) if total else 0.0
        return passed, total, pct

    spec_p, spec_t, spec_pct = _rate(by_type["spec"])
    gap_p, gap_t, gap_pct = _rate(by_type["gap"])
    oos_p, oos_t, oos_pct = _rate(by_type["out_of_scope"])
    cas_p, cas_t, cas_pct = _rate(by_type["casual"])
    all_p, all_t, all_pct = _rate(results)

    lines: list[str] = [
        "# Evaluasi Layanan RAG `/answer` — Afitria Socks (A26-CS195)",
        "",
        f"- **Tanggal:** {date.today().isoformat()}",
        f"- **Model Chat:** `{chat_model}` (`temperature=0.2`, `thinking_level=minimal`, `max_output_tokens=256`, SDK retry disabled `attempts=1`)",
        f"- **Model Embedding:** `{embed_model}` (`output_dimensionality=768`, `IndexFlatIP` cosine, normalisasi slang sebelum embedding, LRU cache maks 256 query)",
        f"- **Konfigurasi Retrieval:** `RAG_TOP_K={top_k}`, `RAG_MIN_SCORE={active_threshold:.2f}`, `RAG_TIMEOUT_S={timeout_s}`",
        f"- **Status Set Uji:** `{dataset_meta.get('status', 'draft')}` — {dataset_meta.get('note', '')}",
        "",
        "## 1. Kalibrasi Threshold `RAG_MIN_SCORE`",
        "",
        "Distribusi skor kemiripan cosine top-1 (FAISS `IndexFlatIP` dengan vektor L2-normalized setelah normalisasi slang) pada seluruh pertanyaan evaluasi:",
        "",
        "| Kelompok | Jumlah | Min | P10 | Median | P90 | Maks |",
        "|---|---:|---:|---:|---:|---:|---:|",
    ]
    for grp, label in (
        ("spec", "Spesifikasi (`spec`)"),
        ("gap", "Keterbatasan Info (`gap`)"),
        ("casual", "Gaya Pembeli Asli (`casual`)"),
        ("out_of_scope", "Luar Konteks (`out_of_scope`)"),
    ):
        st = score_stats.get(grp)
        if st:
            lines.append(
                f"| {label} | {int(st['count'])} | {st['min']:.4f} | {st['p10']:.4f} | {st['median']:.4f} | {st['p90']:.4f} | {st['max']:.4f} |"
            )

    lines.extend(
        [
            "",
            f"- **Rekomendasi hasil kalibrasi:** `RAG_MIN_SCORE={recommended_threshold:.2f}` (dipakai pada run ini: `{active_threshold:.2f}`).",
            "- Nilai ini memisahkan skor pertanyaan luar konteks agar langsung ditahan oleh penjaga skor (`grounded=false`, tanpa memanggil LLM) sekaligus menjaga pertanyaan spesifikasi, gap, dan pertanyaan pembeli kasual tetap lolos ke LLM.",
            "",
            "## 2. Ringkasan Hasil Evaluasi & Perbandingan vs Baseline Sebelumnya",
            "",
            f"Perbandingan run saat ini ({date.today().isoformat()}) terhadap baseline sebelumnya ({BASELINE_PREV_RUN['date']}: {BASELINE_PREV_RUN['config']}):",
            "",
            f"| Metrik / Kelompok | Sebelumnya (`{BASELINE_PREV_RUN['date']}`) | Saat Ini | Target | Status |",
            "|---|---|---|---|---|",
            f"| Spesifikasi (`spec`) | {BASELINE_PREV_RUN['spec']} | **{spec_p}/{spec_t} ({spec_pct:.1f}%)** | ≥ 80% | {'PASS' if spec_pct >= 80.0 else 'FAIL'} |",
            f"| Keterbatasan Info (`gap`) | {BASELINE_PREV_RUN['gap']} | **{gap_p}/{gap_t} ({gap_pct:.1f}%)** | Mengakui info belum tersedia | {'PASS' if gap_pct >= 80.0 else 'FAIL'} |",
            f"| Gaya Pembeli Asli (`casual`) | {BASELINE_PREV_RUN['casual']} | **{cas_p}/{cas_t} ({cas_pct:.1f}%)** | ≥ 80% | {'PASS' if cas_pct >= 80.0 else 'FAIL'} |",
            f"| Luar Konteks (`out_of_scope`) | {BASELINE_PREV_RUN['out_of_scope']} | **{oos_p}/{oos_t} ({oos_pct:.1f}%)** | 10/10 (100%) ditolak | {'PASS' if oos_p == oos_t and oos_t > 0 else 'FAIL'} |",
            f"| **Total Keseluruhan** | {BASELINE_PREV_RUN['total']} | **{all_p}/{all_t} ({all_pct:.1f}%)** | — | — |",
            f"| Persentase Timeout (`HTTP 504`) | {BASELINE_PREV_RUN['timeout']} | **{timeout_count}/{total_n} ({timeout_pct:.1f}%)** | 0% | {'PASS' if timeout_count == 0 else 'WARN'} |",
            f"| Error non-504 (`HTTP 503`/lain) | 0 | **{error_count}** | 0 | {'PASS' if error_count == 0 else 'WARN'} |",
            f"| Latensi p50 (**semua request, termasuk timeout**) | {BASELINE_PREV_RUN['p50_all_ms']} ms | **{p50_all:.0f} ms** | — | — |",
            f"| Latensi p95 (**semua request, termasuk timeout**) | {BASELINE_PREV_RUN['p95_all_ms']} ms | **{p95_all:.0f} ms** | < 2200 ms | {'PASS' if p95_all < 2200.0 and all_latencies else 'WARN'} |",
            f"| Latensi Maks (**semua request**) | {BASELINE_PREV_RUN['max_all_ms']} ms | **{max_all:.0f} ms** | < 2200 ms | {'PASS' if max_all < 2200.0 and all_latencies else 'WARN'} |",
            f"| Latensi p50 / p95 (HTTP 200 saja) | {BASELINE_PREV_RUN['p50_ok_ms']} ms / {BASELINE_PREV_RUN['p95_ok_ms']} ms | **{p50_ok:.0f} ms / {p95_ok:.0f} ms** (maks {max_ok:.0f} ms) | < 2200 ms | {'PASS' if p95_ok < 2200.0 and ok_latencies else 'FAIL'} |",
            "",
            "## 3. Hasil Per Pertanyaan",
            "",
            "| # | Tipe | Pertanyaan | Top Score | Grounded | HTTP | Latensi (ms) | Status | Jawaban / Catatan |",
            "|---:|---|---|---:|:---:|---:|---:|:---:|---|",
        ]
    )

    for idx, r in enumerate(results, start=1):
        status_str = "PASS" if r["passed"] else "FAIL"
        grounded_str = (
            "true"
            if r["grounded"] is True
            else ("false" if r["grounded"] is False else "-")
        )
        ans_preview = (
            _md_escape(r["answer"], 110)
            if r["answer"]
            else _md_escape(r["reason"], 110)
        )
        lines.append(
            f"| {idx} | `{r['type']}` | {_md_escape(r['q'], 80)} | {r['top_score']:.4f} | `{grounded_str}` | {r['status_code']} | {r['latency_ms']} | **{status_str}** | {ans_preview} |"
        )

    failures = [r for r in results if not r["passed"]]
    lines.extend(["", "## 4. Catatan & Rencana Perbaikan", ""])
    if not failures:
        lines.append(
            "- Seluruh pertanyaan evaluasi lulus dan target spesifikasi (≥80%), penolakan luar konteks (10/10), serta latensi p95 (<2,2 detik) tercapai."
        )
    else:
        lines.append(f"- Terdapat **{len(failures)}** item yang gagal pada run ini:")
        for f in failures:
            lines.append(
                f"  - `{f['type']}` — \"{_md_escape(f['q'], 80)}\" (HTTP {f['status_code']}, top_score={f['top_score']:.4f}): {f['reason']}."
            )
        lines.append(
            "- Rencana tindak lanjut: verifikasi set pertanyaan final bersama PIC UMKM, pantau variasi latensi jaringan ke Gemini API (terutama bila p95 mendekati 2,2 detik), dan sesuaikan `RAG_TOP_K` atau pemecahan chunk bila ada pertanyaan spesifikasi yang belum terambil di top-4."
        )

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description="Evaluate Afitria Socks RAG /answer endpoint.")
    parser.add_argument("--questions", type=Path, default=DEFAULT_QUESTIONS_PATH)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT_MD)
    parser.add_argument("--url", type=str, default=DEFAULT_ENDPOINT)
    parser.add_argument(
        "--delay",
        type=float,
        default=4.2,
        help="Delay after LLM-backed requests (s) to stay under Gemini free-tier 15 RPM limit",
    )
    parser.add_argument(
        "--calibrate-only",
        action="store_true",
        help="Only compute score distribution & recommended RAG_MIN_SCORE without calling /answer.",
    )
    parser.add_argument(
        "--active-threshold",
        type=float,
        default=None,
        help="Override displayed active RAG_MIN_SCORE in the report.",
    )
    args = parser.parse_args()

    raw = json.loads(args.questions.read_text(encoding="utf-8"))
    questions: list[dict[str, Any]] = raw["questions"] if isinstance(raw, dict) else raw
    dataset_meta = raw if isinstance(raw, dict) else {}

    print(f"Loaded {len(questions)} eval questions from {args.questions}")
    per_item_scores, score_stats, recommended = compute_score_distribution(questions)

    print("=== Score Distribution (FAISS cosine top-1) ===")
    for grp, st in score_stats.items():
        print(
            f"  {grp:<12} n={int(st['count']):2d}  min={st['min']:.4f}  p10={st['p10']:.4f}  "
            f"med={st['median']:.4f}  p90={st['p90']:.4f}  max={st['max']:.4f}"
        )
    print(f"Recommended RAG_MIN_SCORE: {recommended:.2f}")

    if args.calibrate_only:
        for item, sc in zip(questions, per_item_scores):
            print(f"  [{item['type']:<12}] {sc['top_score']:.4f} ({sc['top_id']:<20}) :: {item['q']}")
        return

    cfg = RAGConfig.from_env()
    api_key = (os.getenv("AI_SERVICE_KEY") or "dev-secret-key").strip()
    active_threshold = (
        args.active_threshold if args.active_threshold is not None else cfg.min_score
    )

    results: list[dict[str, Any]] = []
    with httpx.Client(timeout=10.0) as http:
        for idx, (item, sc) in enumerate(zip(questions, per_item_scores), start=1):
            t0 = time.perf_counter()
            try:
                resp = http.post(
                    args.url,
                    headers={"X-API-Key": api_key, "Content-Type": "application/json"},
                    json={"question": item["q"]},
                )
                elapsed_ms = int(round((time.perf_counter() - t0) * 1000.0))
                status_code = resp.status_code
                try:
                    body = resp.json()
                except Exception:
                    body = {}
            except Exception as exc:
                elapsed_ms = int(round((time.perf_counter() - t0) * 1000.0))
                status_code = 0
                body = {"detail": str(exc)}

            passed, reason = evaluate_answer(item, status_code, body)
            reported_latency = (
                int(body["latency_ms"])
                if status_code == 200 and isinstance(body.get("latency_ms"), int)
                else elapsed_ms
            )
            results.append(
                {
                    "q": item["q"],
                    "type": item["type"],
                    "top_score": sc["top_score"],
                    "top_id": sc["top_id"],
                    "status_code": status_code,
                    "grounded": body.get("grounded") if status_code == 200 else None,
                    "latency_ms": reported_latency,
                    "answer": str(body.get("answer") or ""),
                    "passed": passed,
                    "reason": reason,
                }
            )
            tag = "PASS" if passed else "FAIL"
            print(
                f"[{idx:02d}/{len(questions)}] {tag} ({item['type']:<12}) "
                f"HTTP {status_code} {reported_latency:4d}ms score={sc['top_score']:.4f} "
                f"grounded={body.get('grounded')} :: {item['q'][:50]}"
            )
            if idx < len(questions) and args.delay > 0:
                pause = 0.5 if (status_code == 200 and body.get("grounded") is False) else args.delay
                time.sleep(pause)

    write_report(
        args.output,
        dataset_meta=dataset_meta,
        results=results,
        score_stats=score_stats,
        recommended_threshold=recommended,
        active_threshold=active_threshold,
        chat_model=cfg.chat_model,
        embed_model=cfg.embed_model,
        top_k=cfg.top_k,
        timeout_s=cfg.timeout_s,
    )
    print(f"\nReport written to {args.output}")


if __name__ == "__main__":
    main()
