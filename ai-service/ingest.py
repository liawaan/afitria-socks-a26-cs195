"""Build the FAISS vector store and chunks metadata from Afitria Socks data sources."""

from __future__ import annotations

import argparse
import csv
import json
import re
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
MAX_PRICE_CHUNK_CHARS = 1200
EXCLUDED_PRODUCT_IDS = {"22100396680"}  # GIFT (Grade B), hadiah, tidak dijual
OBSOLETE_GAP_IDS = {"ukuran-cm"}
FACT_TEXT_OVERRIDES: dict[str, str] = {
    "bahan": (
        "Mayoritas produk berbahan nilon/nylon spandex; kaos kaki sekolah berbahan katun PE. "
        "Bahan bisa berbeda per produk."
    ),
}
EXTRA_FACTS: list[dict[str, Any]] = [
    {
        "id": "ukuran-cm",
        "title": "Fakta Toko: Ukuran Cm Per Produk",
        "text": (
            "Ukuran dalam cm berbeda tiap produk; lihat deskripsi produk masing-masing (tidak berlaku umum untuk semua seri):\n"
            "- Afitria - 12 Pasang Kaos kaki Jempol Muslimah Nylon Polos Hitam S-M-L-XL long (id 28077586775): S (bisa untuk SD) 27–28 cm, M (bisa untuk SMP) 32–33 cm, L (bisa untuk SMA) 36–37 cm.\n"
            "- Afitria - 12 Pasang Kaos kaki Jempol Nylon Polos Hitam & putih bisa untuk Sekolah (id 20272132607): S (bisa untuk SD) 22–24 cm, M (bisa untuk SMP) 28–30 cm, L (bisa untuk SMA) 35–37 cm, Long (bisa untuk paskibra) 39–41 cm.\n"
            "- Afitria - 12 Pasang Kaos Kaki Jempol nilon Polosan Krem Coksu Telapak & No Tapak S-M-L-XL (id 41026306036): S dewasa menutup mata kaki (bisa untuk anak), M di bawah betis, L sebetis, Long di bawah lutut (tanpa angka cm).\n"
            "- Afitria - 12 pasang Kaos Kaki Jempol Muslimah Nylon Polos COKSU Tapak S-M-L-XL (id 23021811312): S dewasa menutup mata kaki (bisa untuk anak), M sebetis, L menutup betis, Long di bawah lutut (tanpa angka cm).\n"
            "- 12 PASANG KAOS KAKI SEKOLAH (PE) (id 17402777877, katun PE): memakai jenjang sekolah, bukan S/M/L — TK ±25 cm, SD ±27–29 cm, SMP ±32–33 cm, SMA ±36–38 cm.\n"
            "- PerPasang kaos kaki Sekolah bahan katun PE SD SMP SMA (id 17302811430, katun PE): memakai jenjang sekolah, bukan S/M/L — SD ±27–29 cm, SMP ±32–33 cm, SMA ±36–38 cm.\n"
            "- Afitria - 12 Pasang Kaos kaki Anak jempol nylon Motif MOBIL KATAK (id 1985653954) & Motif STRAWBERRY (id 7010093891): ukuran Anak untuk TK/SD, panjang ±24–27 cm.\n"
            "- PerPasang Kaos Kaki Jempol Nilon Anak motif Karakter lucu (id 5500247640): panjang standar 23–26 cm.\n"
            "- Afitria - 12 Pasang Kaos kaki Anak jempol nylon Motif&warna MiX (id 5700697659): panjang ±22–26 cm."
        ),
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


_SEO_SLASH_RE = re.compile(r"\s*//.*$|\s+/\S*(?:/\S+)+.*$")
_BOILERPLATE_VAR_RE = re.compile(r",?\s*tdk\s+merincikan\s+warna\b", re.IGNORECASE)
_PACK_GROUP_RE = re.compile(r"\b(\d+)\s*(?:pasang|psg)\b", re.IGNORECASE)
_SIZE_GROUP_RE = re.compile(
    r"\b(xl\s*long|long\s*xl|xl|s|m|l|anak|sd|smp|sma|tk|paud)\b", re.IGNORECASE
)


def _compact_product_name(nama: str) -> str:
    """Strip Shopee SEO slash-spam while keeping the readable product title."""
    cleaned = _SEO_SLASH_RE.sub("", nama).strip()
    cleaned = re.sub(r"\s{2,}", " ", cleaned)
    return cleaned or nama.strip()


def _compact_variant_label(variasi: str) -> str:
    label = _BOILERPLATE_VAR_RE.sub("", variasi).strip(" ,-")
    label = re.sub(r"\s{2,}", " ", label)
    return label or "Standar"


def _variant_group_key(variasi: str) -> str:
    """Group variants by pack count and/or size bucket for clean splitting."""
    pack_m = _PACK_GROUP_RE.search(variasi)
    size_m = _SIZE_GROUP_RE.search(variasi)
    parts: list[str] = []
    if pack_m:
        parts.append(f"{pack_m.group(1)} Pasang")
    if size_m:
        parts.append(re.sub(r"\s+", " ", size_m.group(1).upper()))
    return " ".join(parts) if parts else "Lainnya"


def load_price_chunks(
    details_csv: Path,
    products_by_id: dict[str, dict[str, str]],
    max_chars: int = MAX_PRICE_CHUNK_CHARS,
) -> list[dict[str, Any]]:
    """Group data/products_details.csv by id_produk into compact price & variant chunks.

    Each variant is formatted as a single concise line without repetitive boilerplate.
    If a product's price chunk exceeds `max_chars`, it is split by pack/size group.
    """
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
        nama_full = (prod.get("nama_produk") or f"Produk {pid}").strip()
        nama_short = _compact_product_name(nama_full)
        url = (prod.get("url") or "").strip()

        header = f"Harga & varian: {nama_short}"
        entries: list[tuple[str, str]] = []
        for row in rows:
            raw_var = (row.get("variasi") or "").strip()
            variasi = _compact_variant_label(raw_var)
            harga_diskon = (row.get("harga_diskon") or "").strip()
            harga_asli = (row.get("harga_asli") or "").strip()
            diskon_pct = _format_discount_pct(row.get("diskon") or "")

            if not harga_asli and harga_diskon in ("", "Rp0", "0"):
                line = f"- {variasi}: belum tersedia"
            elif harga_asli and diskon_pct:
                line = f"- {variasi}: {harga_diskon} (asli {harga_asli}, -{diskon_pct})"
            elif harga_diskon:
                line = f"- {variasi}: {harga_diskon}"
            elif harga_asli:
                line = f"- {variasi}: {harga_asli}"
            else:
                continue
            entries.append((_variant_group_key(raw_var), line))

        full_text = "\n".join([header] + [line for _, line in entries])
        if len(full_text) <= max_chars:
            chunk: dict[str, Any] = {
                "id": f"price-{pid}",
                "type": "price",
                "title": f"Harga & varian: {nama_short}",
                "text": full_text,
            }
            if url:
                chunk["url"] = url
            chunks.append(chunk)
            continue

        # Split by pack/size groups while keeping each chunk <= max_chars.
        by_group: dict[str, list[str]] = defaultdict(list)
        group_order: list[str] = []
        for gkey, line in entries:
            if gkey not in by_group:
                group_order.append(gkey)
            by_group[gkey].append(line)

        part_lines_list: list[tuple[list[str], list[str]]] = []
        cur_groups: list[str] = []
        cur_lines: list[str] = []
        cur_len = len(header) + 20

        for gkey in group_order:
            glines = by_group[gkey]
            g_len = sum(len(l) + 1 for l in glines)
            if cur_lines and cur_len + g_len > max_chars:
                part_lines_list.append((cur_groups, cur_lines))
                cur_groups = []
                cur_lines = []
                cur_len = len(header) + 20

            # If a single group itself exceeds max_chars, split line-by-line within that group.
            if len(header) + 20 + g_len > max_chars:
                for l in glines:
                    if cur_lines and cur_len + len(l) + 1 > max_chars:
                        part_lines_list.append((cur_groups or [gkey], cur_lines))
                        cur_groups = []
                        cur_lines = []
                        cur_len = len(header) + 20
                    if gkey not in cur_groups:
                        cur_groups.append(gkey)
                    cur_lines.append(l)
                    cur_len += len(l) + 1
            else:
                cur_groups.append(gkey)
                cur_lines.extend(glines)
                cur_len += g_len

        if cur_lines:
            part_lines_list.append((cur_groups, cur_lines))

        for idx, (glabels, plines) in enumerate(part_lines_list, start=1):
            label_str = ", ".join(glabels[:4])
            part_header = f"{header} [{label_str}]"
            cid = f"price-{pid}" if idx == 1 else f"price-{pid}-p{idx}"
            title = (
                f"Harga & varian: {nama_short}"
                if idx == 1
                else f"Harga & varian: {nama_short} ({label_str})"
            )
            chunk = {
                "id": cid,
                "type": "price",
                "title": title,
                "text": "\n".join([part_header] + plines),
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
        answer = FACT_TEXT_OVERRIDES.get(fid, str(item.get("answer", "")).strip())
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
