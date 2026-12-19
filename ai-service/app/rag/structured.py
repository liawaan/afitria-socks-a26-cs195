"""Deterministic lookup for structured facts already present in the vector metadata."""

from __future__ import annotations

from dataclasses import dataclass
import re
from typing import Any


PRICE_OR_STOCK_RE = re.compile(
    r"\b(harga|harganya|price|stok|stock|ready|ketersediaan)\b|"
    r"\bmasih\s+(?:ada|tersedia)\b|"
    r"\b(?:produk|barang|varian|warna|ukuran)\s+(?:[a-z0-9-]+\s+)?tersedia\b",
    re.IGNORECASE,
)
# TODO(team): Price chunks are still ingested into FAISS (ingest.py) and then
# filtered out in router._safe_context_hits(). Decide with the team whether to
# stop ingesting price chunks once the dynamic price/stock handoff policy is final.
CATALOG_DOMAIN_RE = re.compile(
    r"\b(kaos\s*kaki|kaoskaki|kaus\s*kaki|socks|afitria|produk|barang|"
    r"varian|variasi|etalase|katalog|pasang|psg|lusin|lusinan|"
    r"jempol|muslimah|nilon|nylon|spande[kx]|katun|tapak|embos|"
    r"wudhu|paskibra|sekolah|ukuran|ukurannya|size|uk|motif|warna)\b",
    re.IGNORECASE,
)
MATERIAL_RE = re.compile(
    r"\b(bahan|bahannya|material|terbuat|komposisi)\b", re.IGNORECASE
)
MATERIAL_EXPLANATION_RE = re.compile(
    r"\b(panas|adem|melar|elastis|ketebalan|tebal|tipis|nyaman)\b",
    re.IGNORECASE,
)
SIZE_RE = re.compile(
    r"\b(?:ukuran|size|uk)\s*[-:.]?\s*(xl\s*/?\s*long|xl|long|s|m|l|tk|sd|smp|sma)\b"
    r"|\b(xl\s*/?\s*long|tk|sd|smp|sma)\b"
    r"|\b(\d+(?:[.,]\d+)?\s*(?:s/d|sampai|[-–])?\s*(?:\d+(?:[.,]\d+)?\s*)?cm)\b",
    re.IGNORECASE,
)
CM_LINE_RE = re.compile(
    r"\b\d+(?:[.,]\d+)?(?:-an)?\s*(?:cm|(?:s/d|sampai|[-–])\s*\d+(?:[.,]\d+)?(?:-an)?\s*cm)\b",
    re.IGNORECASE,
)
SIZE_REQUEST_RE = re.compile(r"\b(ukuran|ukurannya|size|panjang|panjangnya|cm)\b", re.IGNORECASE)
TOKEN_RE = re.compile(r"[a-z0-9]+", re.IGNORECASE)
PRODUCT_ID_RE = re.compile(r"\b\d{7,}\b")
SPLIT_CHUNK_RE = re.compile(r"-p\d+$")

STOP_WORDS = {
    "ada",
    "afitria",
    "apa",
    "apakah",
    "berapa",
    "bisa",
    "buat",
    "dan",
    "dari",
    "di",
    "dong",
    "ini",
    "itu",
    "jadi",
    "kaki",
    "kaos",
    "kak",
    "mana",
    "mau",
    "min",
    "nya",
    "produk",
    "saya",
    "silakan",
    "socks",
    "untuk",
    "warna",
    "yang",
    "ya",
    "jempol",
    "uk",
    "ukuran",
    "ukurannya",
    "size",
    "cm",
    "panjang",
    "panjangnya",
    "bahan",
    "bahannya",
    "material",
    "terbuat",
    "komposisi",
    "harga",
    "harganya",
    "price",
    "stok",
    "stock",
    "ready",
    "ketersediaan",
    "tersedia",
    "s",
    "m",
    "l",
    "xl",
    "long",
}

MATERIAL_FACT_IDS = {"fact-bahan", "fact-material"}
DYNAMIC_DATA_UNAVAILABLE = (
    "Harga dan stok dapat berubah, sedangkan sumber katalog yang tersedia tidak "
    "memvalidasi kondisi terbaru. Silakan periksa variasi produk di toko Shopee "
    "Afitria Socks sebelum memesan."
)
CLARIFY_PRODUCT = (
    "Agar tidak salah memberikan informasi, mohon sebutkan nama produk atau "
    "variasi yang dimaksud."
)


@dataclass(frozen=True)
class StructuredResult:
    answer: str
    chunks: list[dict[str, Any]]
    grounded: bool
    handoff: bool = False
    clarify: bool = False


def _entity_tokens(text: str) -> set[str]:
    words = {token.casefold() for token in TOKEN_RE.findall(text)}
    aliases = {
        "nylon": "nilon",
        "spandek": "spandex",
        "psg": "pasang",
        "lusinan": "lusin",
    }
    return {
        aliases.get(word, word)
        for word in words
        if word not in STOP_WORDS
    }


def _extract_sizes(question: str) -> list[str]:
    sizes: list[str] = []
    for match in SIZE_RE.finditer(question):
        raw = next((g for g in match.groups() if g), "")
        normalized = re.sub(r"\s*/\s*", " ", re.sub(r"\s+", " ", raw)).casefold().strip()
        if normalized and normalized not in sizes:
            sizes.append(normalized)
    return sizes


def _product_groups(
    chunks: list[dict[str, Any]],
) -> list[tuple[str, list[dict[str, Any]]]]:
    grouped: dict[str, list[dict[str, Any]]] = {}
    for chunk in chunks:
        if chunk.get("type") != "product":
            continue
        chunk_id = str(chunk.get("id", ""))
        product_id = SPLIT_CHUNK_RE.sub("", chunk_id)
        if product_id:
            grouped.setdefault(product_id, []).append(chunk)
    return list(grouped.items())


def _find_product(
    question: str, chunks: list[dict[str, Any]]
) -> tuple[list[dict[str, Any]] | None, bool]:
    product_groups = _product_groups(chunks)
    explicit_id = PRODUCT_ID_RE.search(question)
    if explicit_id:
        for product_id, group in product_groups:
            if explicit_id.group() in product_id:
                return group, False

    query_tokens = _entity_tokens(question)
    if len(query_tokens) < 2:
        return None, False

    scored: list[tuple[int, float, float, list[dict[str, Any]]]] = []
    for _, group in product_groups:
        title = str(group[0].get("title", "")).split("//", 1)[0]
        title_tokens = _entity_tokens(title)
        overlap = query_tokens & title_tokens
        if len(overlap) >= 2:
            scored.append(
                (
                    len(overlap),
                    len(overlap) / len(query_tokens),
                    len(overlap) / max(len(title_tokens), 1),
                    group,
                )
            )

    if not scored:
        return None, False

    scored.sort(key=lambda result: (result[0], result[1], result[2]), reverse=True)
    top = scored[0]
    tied = [
        item
        for item in scored[1:]
        if item[0] == top[0]
        and abs(item[1] - top[1]) < 0.001
        and abs(item[2] - top[2]) < 0.05
    ]
    if tied:
        return None, True
    if top[1] < 0.6:
        return None, False
    return top[3], False


def _fact_material(chunks: list[dict[str, Any]]) -> dict[str, Any] | None:
    return next(
        (
            chunk
            for chunk in chunks
            if chunk.get("type") == "fact"
            and str(chunk.get("id", "")).casefold() in MATERIAL_FACT_IDS
        ),
        None,
    )


def _description_lines(text: str) -> list[str]:
    lines = text.splitlines()
    for index, line in enumerate(lines):
        match = re.match(
            r"\s*Deskripsi\s*&\s*ukuran(?:\s*\(lanjutan\))?:\s*(.*)$",
            line,
            re.IGNORECASE,
        )
        if match:
            content = [match.group(1)] if match.group(1).strip() else []
            return content + lines[index + 1 :]
    return []


def _extract_size_line(lines: list[str], size: str) -> str | None:
    if size == "xl long":
        size_expr = r"xl\s*/?\s*long"
    else:
        size_expr = re.escape(size)
    line_pattern = re.compile(
        rf"(?<![a-z0-9])(?:comp[- ]*)?{size_expr}(?![a-z0-9])",
        re.IGNORECASE,
    )
    for idx, raw_line in enumerate(lines):
        cleaned = raw_line.strip()
        if not cleaned or not line_pattern.search(cleaned):
            continue
        snippet = cleaned.lstrip("-*• ").strip()
        if not CM_LINE_RE.search(snippet) and idx + 1 < len(lines):
            next_cleaned = lines[idx + 1].strip().lstrip("-*• ").strip()
            if next_cleaned and CM_LINE_RE.search(next_cleaned):
                return f"{snippet}: {next_cleaned}"
        return snippet
    return None


def _is_catalog_query(question: str, chunks: list[dict[str, Any]]) -> bool:
    if CATALOG_DOMAIN_RE.search(question):
        return True
    product_group, ambiguous = _find_product(question, chunks)
    return product_group is not None or ambiguous


def retrieve_structured_answer(
    question: str, chunks: list[dict[str, Any]]
) -> StructuredResult | None:
    """Return a deterministic result for known structured attributes, or None for L2."""
    if PRICE_OR_STOCK_RE.search(question) and _is_catalog_query(question, chunks):
        return StructuredResult(
            answer=DYNAMIC_DATA_UNAVAILABLE,
            chunks=[],
            grounded=False,
            handoff=True,
        )

    wants_material = bool(MATERIAL_RE.search(question))
    requested_sizes = _extract_sizes(question)
    wants_size = bool(SIZE_REQUEST_RE.search(question)) or bool(requested_sizes)
    if MATERIAL_EXPLANATION_RE.search(question):
        return None
    if not wants_material and not wants_size:
        return None

    query_tokens = _entity_tokens(question)
    product_group, ambiguous = _find_product(question, chunks)
    if ambiguous:
        return None

    if product_group is None:
        if wants_material and not wants_size and not query_tokens:
            fact = _fact_material(chunks)
            if fact:
                text = str(fact.get("text", "")).split("\nSumber:", 1)[0].strip()
                text = text.split("\nTopik terkait:", 1)[0].strip()
                return StructuredResult(
                    answer=text,
                    chunks=[fact],
                    grounded=True,
                )
        return None

    answer_parts: list[str] = []
    answer_chunks: list[dict[str, Any]] = []
    title = str(product_group[0].get("title", "Produk ini"))

    if wants_material:
        for chunk in product_group:
            match = re.search(
                r"(?im)^Bahan:\s*(.+)$", str(chunk.get("text", ""))
            )
            if match:
                material = match.group(1).strip()
                if material.casefold() not in {"", "tidak dicantumkan"}:
                    answer_parts.append(f"{title} berbahan {material}.")
                    answer_chunks.append(product_group[0])
                    break

    if wants_size:
        if requested_sizes:
            matched_snippets: list[str] = []
            matched_chunk: dict[str, Any] | None = None
            for size in requested_sizes:
                found: str | None = None
                for chunk in product_group:
                    lines = _description_lines(str(chunk.get("text", "")))
                    found = _extract_size_line(lines, size)
                    if found:
                        matched_chunk = chunk
                        break
                if found:
                    if found not in matched_snippets:
                        matched_snippets.append(found)
                else:
                    return None
            if matched_snippets and matched_chunk is not None:
                answer_parts.append(
                    f"Untuk {title}, {'; '.join(matched_snippets)}."
                )
                answer_chunks.append(matched_chunk)
        else:
            # One-size product asking length in cm without a specific size label.
            cm_lines: list[tuple[str, dict[str, Any]]] = []
            for chunk in product_group:
                for line in _description_lines(str(chunk.get("text", ""))):
                    cleaned = line.strip().lstrip("-*• ").strip()
                    if cleaned and CM_LINE_RE.search(cleaned):
                        cm_lines.append((cleaned, chunk))
            if len(cm_lines) == 1:
                answer_parts.append(f"Untuk {title}, {cm_lines[0][0]}.")
                answer_chunks.append(cm_lines[0][1])
            else:
                return None

    expected_answers = int(wants_material) + int(wants_size)
    if answer_parts and len(answer_parts) == expected_answers:
        return StructuredResult(
            answer=" ".join(answer_parts),
            chunks=list({chunk["id"]: chunk for chunk in answer_chunks}.values()),
            grounded=True,
        )

    return None
