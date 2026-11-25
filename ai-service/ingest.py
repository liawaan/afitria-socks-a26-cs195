"""Build the FAISS vector store and chunks metadata from Afitria Socks data sources."""

from __future__ import annotations

import argparse
import csv
import json
import sys
import time
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

import faiss
import numpy as np

# Allow running as `python ingest.py` from `ai-service/` or repo root.
AI_SERVICE_DIR = Path(__file__).resolve().parent
REPO_ROOT = AI_SERVICE_DIR.parent
if str(AI_SERVICE_DIR) not in sys.path:
    sys.path.insert(0, str(AI_SERVICE_DIR))

from app.rag.config import RAGConfig
from app.rag.gemini_client import GeminiClient

DEFAULT_PRODUCTS_CSV = REPO_ROOT / "data" / "products.csv"
DEFAULT_DETAILS_CSV = REPO_ROOT / "data" / "products_details.csv"
DEFAULT_KNOWLEDGE_JSON = (
    REPO_ROOT / "backend-gateway" / "src" / "data" / "knowledge.json"
)
DEFAULT_OUTPUT_DIR = AI_SERVICE_DIR / "vector_store"
MAX_PRODUCT_CHUNK_CHARS = 1500
EXCLUDED_PRODUCT_IDS = {"22100396680"}  # GIFT (Grade B), hadiah, tidak dijual
OBSOLETE_GAP_IDS = {"ukuran-cm"}
EXTRA_FACTS: list[dict[str, Any]] = [
    {
        "id": "ukuran-cm",
        "title": "Fakta Toko: Ukuran Cm",
        "text": "Ukuran dalam cm berbeda tiap produk; lihat deskripsi produk.",
    }
]


def _clean_whitespace(value: str | None) -> str:
    if not value:
        return ""
    lines = [line.strip() for line in value.replace("\r\n", "\n").split("\n")]
    compact: list[str] = []
    for line in lines:
        if line or (compact and compact[-1] != ""):
            compact.append(line)
    return "\n".join(compact).strip()


def _split_text(text: str, limit: int) -> list[str]:
    """Split text into chunks of roughly <= limit chars on paragraph/line/space boundaries."""
    if len(text) <= limit:
        return [text]

    parts: list[str] = []
    remaining = text
    while len(remaining) > limit:
        window = remaining[:limit]
        cut = window.rfind("\n\n")
        if cut < limit // 3:
            cut = window.rfind("\n")
        if cut < limit // 3:
            cut = window.rfind(" ")
        if cut <= 0:
            cut = limit
        parts.append(remaining[:cut].strip())
        remaining = remaining[cut:].strip()
    if remaining:
        parts.append(remaining)
    return parts


def _format_product_header(row: dict[str, str]) -> str:
    nama = (row.get("nama_produk") or "").strip()
    kategori = (row.get("kategori") or "").strip() or "tidak dicantumkan"
    bahan = (row.get("bahan") or "").strip() or "tidak dicantumkan"
    harga_min = (row.get("harga_min") or "").strip()
    harga_max = (row.get("harga_max") or "").strip()
    if harga_min and harga_max and harga_min != harga_max:
        harga_str = f"{harga_min} – {harga_max}"
    else:
        harga_str = harga_min or harga_max or "tidak dicantumkan"
    terjual = (row.get("terjual") or "").strip() or "0"
    rating = (row.get("rating") or "").strip() or "-"
    total_ulasan = (row.get("total_ulasan") or "").strip() or "0"
    pengiriman = (row.get("info_pengiriman") or "").strip() or "tidak dicantumkan"

    return (
        f"Produk: {nama}\n"
        f"Kategori: {kategori}\n"
        f"Bahan: {bahan}\n"
        f"Harga eceran: {harga_str}\n"
        f"Terjual: {terjual} · Rating: {rating} ({total_ulasan} ulasan)\n"
        f"Pengiriman: {pengiriman}"
    )


def load_product_chunks(
    products_csv: Path, max_chars: int = MAX_PRODUCT_CHUNK_CHARS
) -> tuple[list[dict[str, Any]], dict[str, dict[str, str]]]:
    """Create product profile chunks from data/products.csv using clean_deskripsi."""
    chunks: list[dict[str, Any]] = []
    products_by_id: dict[str, dict[str, str]] = {}

    with open(products_csv, "r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            pid = (row.get("id_produk") or "").strip()
            if not pid or pid in EXCLUDED_PRODUCT_IDS:
                continue
            products_by_id[pid] = row
            nama = (row.get("nama_produk") or "").strip()
            url = (row.get("url") or "").strip()
            clean_desc = _clean_whitespace(row.get("clean_deskripsi"))

            header = _format_product_header(row)
            full_text = f"{header}\nDeskripsi & ukuran: {clean_desc}" if clean_desc else header

            if len(full_text) <= max_chars:
                chunk: dict[str, Any] = {
                    "id": f"prod-{pid}",
                    "type": "product",
                    "title": nama,
                    "text": full_text,
                }
                if url:
                    chunk["url"] = url
                chunks.append(chunk)
            else:
                # Keep header on chunk 1 and `Produk: {nama}` prefix on continuation chunks.
                first_budget = max(200, max_chars - len(header) - len("\nDeskripsi & ukuran: "))
                cont_prefix = f"Produk: {nama}\nDeskripsi & ukuran (lanjutan): "
                cont_budget = max(200, max_chars - len(cont_prefix))

                first_splits = _split_text(clean_desc, first_budget)
                first_desc = first_splits[0]
                rest_desc = "\n".join(first_splits[1:]).strip()

                chunk_texts = [f"{header}\nDeskripsi & ukuran: {first_desc}"]
                if rest_desc:
                    for part in _split_text(rest_desc, cont_budget):
                        chunk_texts.append(f"{cont_prefix}{part}")

                for idx, text in enumerate(chunk_texts, start=1):
                    cid = f"prod-{pid}" if idx == 1 else f"prod-{pid}-p{idx}"
                    chunk = {
                        "id": cid,
                        "type": "product",
                        "title": nama if idx == 1 else f"{nama} (bagian {idx})",
                        "text": text,
                    }
                    if url:
                        chunk["url"] = url
                    chunks.append(chunk)

    return chunks, products_by_id


def _format_discount_pct(raw_discount: str) -> str:
    raw = raw_discount.strip()
    if not raw:
        return ""
    try:
        val = float(raw)
    except ValueError:
        return ""
    if val <= 0:
        return ""
    pct = val * 100.0
    if abs(pct - round(pct)) < 1e-6:
        return f"{int(round(pct))}%"
    return f"{pct:.1f}%"


def load_price_chunks(
    details_csv: Path, products_by_id: dict[str, dict[str, str]]
) -> list[dict[str, Any]]:
    """Group data/products_details.csv by id_produk into one price & variant chunk per product."""
    grouped: dict[str, list[dict[str, str]]] = defaultdict(list)
    order: list[str] = []

    with open(details_csv, "r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            pid = (row.get("id_produk") or "").strip()
            if not pid or pid in EXCLUDED_PRODUCT_IDS:
                continue
            if pid not in grouped:
                order.append(pid)
            grouped[pid].append(row)

    chunks: list[dict[str, Any]] = []
    for pid in order:
        rows = grouped[pid]
        prod = products_by_id.get(pid, {})
        nama = (prod.get("nama_produk") or f"Produk {pid}").strip()
        url = (prod.get("url") or "").strip()

        lines = [f"Harga & varian untuk: {nama}"]
        for row in rows:
            variasi = (row.get("variasi") or "").strip() or "Varian standar"
            harga_diskon = (row.get("harga_diskon") or "").strip()
            harga_asli = (row.get("harga_asli") or "").strip()
            diskon_pct = _format_discount_pct(row.get("diskon") or "")

            if not harga_asli and harga_diskon in ("", "Rp0", "0"):
                lines.append(f"- {variasi}: harga belum tersedia di etalase")
            elif harga_asli and diskon_pct:
                lines.append(
                    f"- {variasi}: {harga_diskon} (harga asli {harga_asli}, diskon {diskon_pct})"
                )
            elif harga_diskon:
                lines.append(f"- {variasi}: {harga_diskon}")
            elif harga_asli:
                lines.append(f"- {variasi}: {harga_asli}")

        chunk: dict[str, Any] = {
            "id": f"price-{pid}",
            "type": "price",
            "title": f"Harga & varian: {nama}",
            "text": "\n".join(lines),
        }
        if url:
            chunk["url"] = url
        chunks.append(chunk)

    return chunks


def load_knowledge_chunks(knowledge_json: Path) -> list[dict[str, Any]]:
    """Read store facts and known information gaps from knowledge.json (read-only)."""
    with open(knowledge_json, "r", encoding="utf-8") as f:
        data = json.load(f)

    chunks: list[dict[str, Any]] = []

    for item in data.get("facts", []):
        fid = str(item["id"]).strip()
        answer = str(item.get("answer", "")).strip()
        source = str(item.get("source", "")).strip()
        keywords = ", ".join(item.get("keywords", []))
        text_lines = [answer]
        if source:
            text_lines.append(f"Sumber: {source}")
        if keywords:
            text_lines.append(f"Topik terkait: {keywords}")

        chunks.append(
            {
                "id": f"fact-{fid}",
                "type": "fact",
                "title": f"Fakta Toko: {fid.replace('-', ' ').title()}",
                "text": "\n".join(text_lines),
            }
        )

    for extra in EXTRA_FACTS:
        chunks.append(
            {
                "id": f"fact-{extra['id']}",
                "type": "fact",
                "title": extra["title"],
                "text": extra["text"],
            }
        )

    for item in data.get("gaps", []):
        gid = str(item["id"]).strip()
        if gid in OBSOLETE_GAP_IDS:
            continue
        answer = str(item.get("answer", "")).strip()
        keywords = ", ".join(item.get("keywords", []))
        text_lines = [f"INFORMASI BELUM TERSEDIA: {answer}"]
        if keywords:
            text_lines.append(f"Topik terkait: {keywords}")

        chunks.append(
            {
                "id": f"gap-{gid}",
                "type": "gap",
                "title": f"Informasi Belum Tersedia: {gid.replace('-', ' ').title()}",
                "text": "\n".join(text_lines),
            }
        )

    return chunks


def build_chunks(
    products_csv: Path = DEFAULT_PRODUCTS_CSV,
    details_csv: Path = DEFAULT_DETAILS_CSV,
    knowledge_json: Path = DEFAULT_KNOWLEDGE_JSON,
    max_chars: int = MAX_PRODUCT_CHUNK_CHARS,
) -> list[dict[str, Any]]:
    """Build all RAG chunks from products, variant prices, and store knowledge."""
    product_chunks, products_by_id = load_product_chunks(products_csv, max_chars=max_chars)
    price_chunks = load_price_chunks(details_csv, products_by_id)
    knowledge_chunks = load_knowledge_chunks(knowledge_json)
    return product_chunks + price_chunks + knowledge_chunks


def run_ingest(
    *,
    products_csv: Path = DEFAULT_PRODUCTS_CSV,
    details_csv: Path = DEFAULT_DETAILS_CSV,
    knowledge_json: Path = DEFAULT_KNOWLEDGE_JSON,
    output_dir: Path = DEFAULT_OUTPUT_DIR,
    batch_size: int = 50,
    max_chars: int = MAX_PRODUCT_CHUNK_CHARS,
    gemini_client: GeminiClient | None = None,
    dry_run: bool = False,
) -> dict[str, Any]:
    """Build chunks, compute Gemini embeddings in batches, and save FAISS + chunks.json."""
    t0 = time.perf_counter()
    chunks = build_chunks(
        products_csv=products_csv,
        details_csv=details_csv,
        knowledge_json=knowledge_json,
        max_chars=max_chars,
    )
    counts = Counter(c["type"] for c in chunks)

    if dry_run:
        elapsed = time.perf_counter() - t0
        return {
            "total_chunks": len(chunks),
            "counts": dict(counts),
            "dim": 0,
            "elapsed_s": elapsed,
            "dry_run": True,
        }

    client = gemini_client or GeminiClient(RAGConfig.from_env())

    all_vectors: list[np.ndarray] = []
    texts = [c["text"] for c in chunks]
    for start in range(0, len(texts), batch_size):
        batch = texts[start : start + batch_size]
        vecs = client.embed(
            batch,
            task_type="RETRIEVAL_DOCUMENT",
            max_retries=5,
            base_delay_s=2.0,
        )
        all_vectors.append(vecs)

    matrix = np.vstack(all_vectors).astype(np.float32)
    faiss.normalize_L2(matrix)

    dim = int(matrix.shape[1])
    index = faiss.IndexFlatIP(dim)
    index.add(matrix)

    output_dir.mkdir(parents=True, exist_ok=True)
    index_path = output_dir / "index.faiss"
    chunks_path = output_dir / "chunks.json"

    faiss.write_index(index, str(index_path))
    with open(chunks_path, "w", encoding="utf-8") as f:
        json.dump(chunks, f, ensure_ascii=False, indent=2)

    elapsed = time.perf_counter() - t0
    return {
        "total_chunks": len(chunks),
        "counts": dict(counts),
        "dim": dim,
        "elapsed_s": elapsed,
        "index_path": str(index_path),
        "chunks_path": str(chunks_path),
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Build FAISS vector store from Afitria Socks data sources."
    )
    parser.add_argument("--products", type=Path, default=DEFAULT_PRODUCTS_CSV)
    parser.add_argument("--details", type=Path, default=DEFAULT_DETAILS_CSV)
    parser.add_argument("--knowledge", type=Path, default=DEFAULT_KNOWLEDGE_JSON)
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUTPUT_DIR)
    parser.add_argument("--batch-size", type=int, default=50)
    parser.add_argument("--max-chars", type=int, default=MAX_PRODUCT_CHUNK_CHARS)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    summary = run_ingest(
        products_csv=args.products,
        details_csv=args.details,
        knowledge_json=args.knowledge,
        output_dir=args.output_dir,
        batch_size=args.batch_size,
        max_chars=args.max_chars,
        dry_run=args.dry_run,
    )

    print("=== Ingest Summary ===")
    print(f"Total chunks : {summary['total_chunks']}")
    for ctype, count in sorted(summary["counts"].items()):
        print(f"  - {ctype:<8}: {count}")
    if summary.get("dry_run"):
        print(f"Dry-run done in {summary['elapsed_s']:.2f}s (no embeddings written)")
    else:
        print(f"Dimension    : {summary['dim']}")
        print(f"Index saved  : {summary['index_path']}")
        print(f"Chunks saved : {summary['chunks_path']}")
        print(f"Elapsed      : {summary['elapsed_s']:.2f}s")


if __name__ == "__main__":
    main()
