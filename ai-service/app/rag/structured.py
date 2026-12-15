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
MATERIAL_RE = re.compile(
    r"\b(bahan|bahannya|material|terbuat|komposisi)\b", re.IGNORECASE
)
MATERIAL_EXPLANATION_RE = re.compile(
    r"\b(panas|adem|melar|elastis|ketebalan|tebal|tipis|nyaman)\b",
    re.IGNORECASE,
)
SIZE_RE = re.compile(
    r"\b(?:ukuran|size|uk)\s*[-:]?\s*(xl\s*long|xl|long|s|m|l)\b",
    re.IGNORECASE,
)
SIZE_REQUEST_RE = re.compile(r"\b(ukuran|size|panjang|cm)\b", re.IGNORECASE)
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
    "pasang",
    "produk",
    "saya",
    "silakan",
    "untuk",
    "warna",
    "yang",
    "ya",
    "jempol",
    "uk",
    "ukuran",
    "size",
    "cm",
    "panjang",
    "berapa",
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
    aliases = {"nylon": "nilon", "spandek": "spandex"}
    return {
        aliases.get(word, word)
        for word in words
        if word not in STOP_WORDS and not word.isdigit()
    }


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

    scored: list[tuple[int, float, list[dict[str, Any]]]] = []
    for _, group in product_groups:
        title = str(group[0].get("title", "")).split("//", 1)[0]
        overlap = query_tokens & _entity_tokens(title)
        if len(overlap) >= 2:
            scored.append((len(overlap), len(overlap) / len(query_tokens), group))

    if not scored:
        return None, False

    scored.sort(key=lambda result: (result[0], result[1]), reverse=True)
    top = scored[0]
    tied = [
        item
        for item in scored[1:]
        if item[0] == top[0] and abs(item[1] - top[1]) < 0.001
    ]
    if tied:
        return None, True
    if top[1] < 0.6:
        return None, False
    return top[2], False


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


def retrieve_structured_answer(
    question: str, chunks: list[dict[str, Any]]
) -> StructuredResult | None:
    """Return a deterministic result for known structured attributes, or None for L2."""
    if PRICE_OR_STOCK_RE.search(question):
        return StructuredResult(
            answer=DYNAMIC_DATA_UNAVAILABLE,
            chunks=[],
            grounded=False,
            handoff=True,
        )

    wants_material = bool(MATERIAL_RE.search(question))
    size_match = SIZE_RE.search(question)
    wants_size = bool(SIZE_REQUEST_RE.search(question))
    if MATERIAL_EXPLANATION_RE.search(question):
        return None
    if not wants_material and not wants_size:
        return None

    product_group, ambiguous = _find_product(question, chunks)
    if ambiguous:
        return StructuredResult(
            answer=CLARIFY_PRODUCT,
            chunks=[],
            grounded=False,
            clarify=True,
        )

    if product_group is None:
        if wants_material and not wants_size:
            fact = _fact_material(chunks)
            if fact:
                text = str(fact.get("text", "")).split("\nSumber:", 1)[0].strip()
                text = text.split("\nTopik terkait:", 1)[0].strip()
                return StructuredResult(
                    answer=text,
                    chunks=[fact],
                    grounded=True,
                )
        return StructuredResult(
            answer=(
                "Mohon sebutkan nama produk dan ukuran yang ingin diketahui."
                if wants_size and not size_match
                else CLARIFY_PRODUCT
            ),
            chunks=[],
            grounded=False,
            clarify=True,
        )

    answer_parts: list[str] = []
    answer_chunks: list[dict[str, Any]] = []
    if wants_material:
        for chunk in product_group:
            match = re.search(
                r"(?im)^Bahan:\s*(.+)$", str(chunk.get("text", ""))
            )
            if match:
                material = match.group(1).strip()
                if material.casefold() not in {"", "tidak dicantumkan"}:
                    title = str(product_group[0].get("title", "Produk ini"))
                    answer_parts.append(f"{title} berbahan {material}.")
                    answer_chunks.append(product_group[0])
                    break

    if wants_size and not size_match:
        return StructuredResult(
            answer="Mohon sebutkan nama produk serta ukuran yang ingin diketahui.",
            chunks=product_group[:1],
            grounded=False,
            clarify=True,
        )

    if size_match:
        size = re.sub(r"\s+", " ", size_match.group(1)).casefold()
        line_pattern = re.compile(
            rf"(?<![a-z0-9])(?:comp[- ]*)?{re.escape(size)}(?![a-z0-9])",
            re.IGNORECASE,
        )
        for chunk in product_group:
            text = str(chunk.get("text", ""))
            relevant_lines = [
                line.strip()
                for line in _description_lines(text)
                if line_pattern.search(line)
            ]
            if relevant_lines:
                title = str(product_group[0].get("title", "Produk ini"))
                answer_parts.append(
                    f"Untuk {title}, {relevant_lines[0].lstrip('- ').strip()}."
                )
                answer_chunks.append(chunk)
                break

    expected_answers = int(wants_material) + int(wants_size)
    if answer_parts and len(answer_parts) == expected_answers:
        return StructuredResult(
            answer=" ".join(answer_parts),
            chunks=list({chunk["id"]: chunk for chunk in answer_chunks}.values()),
            grounded=True,
        )

    if wants_material:
        return StructuredResult(
            answer="Informasi bahan produk tersebut belum tercantum pada data yang tersedia.",
            chunks=product_group[:1],
            grounded=False,
            handoff=True,
        )
    return StructuredResult(
        answer="Ukuran tersebut belum tercantum pada data produk yang tersedia.",
        chunks=product_group[:1],
        grounded=False,
        handoff=True,
    )
