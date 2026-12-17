"""Conservative numeric-claim validation against retrieved context."""

from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
import re
from typing import Any


TIME_COLON_RE = re.compile(r"(?<![\d.,])([01]?\d|2[0-3]):([0-5]\d)(?![\d.,])")
SIZE_CONTEXT_BEFORE_RE = re.compile(r"\b(?:ukuran|size|uk\.?)\s*$", re.IGNORECASE)
SIZE_CONTEXT_AFTER_RE = re.compile(r"^\s*[/,-]\s*(?:s|l|xl)\b", re.IGNORECASE)

NUMBER_RE = re.compile(
    r"(?<![\w])(?P<currency>rp\.?\s*)?"
    r"(?P<first>\d+(?:[.,]\d+)*)"
    r"(?:\s*(?:s/d|sampai|[-–])\s*(?P<second>\d+(?:[.,]\d+)*))?"
    r"(?:\s*(?P<currency_suffix>rupiah|idr)|"
    r"\s*(?P<unit>cm|mm|meter|m|pasang|psg|lusin|hari|jam|tahun|thn|"
    r"%|persen|ulasan|produk|orang|varian))?"
    r"(?![\w])",
    re.IGNORECASE,
)

UNIT_ALIASES = {
    "psg": "pasang",
    "persen": "%",
    "meter": "m",
    "thn": "tahun",
}


@dataclass(frozen=True)
class NumericClaim:
    value: str
    unit: str | None
    currency: bool


def _normalize_number(raw: str) -> str | None:
    value = raw.replace(" ", "")
    if "," in value and "." in value:
        decimal_separator = "," if value.rfind(",") > value.rfind(".") else "."
        grouping_separator = "." if decimal_separator == "," else ","
        value = value.replace(grouping_separator, "")
        value = value.replace(decimal_separator, ".")
    elif "," in value or "." in value:
        separator = "," if "," in value else "."
        left, right = value.rsplit(separator, 1)
        if len(right) == 3:
            value = left + right
        else:
            value = left + "." + right
    try:
        number = Decimal(value)
    except InvalidOperation:
        return None
    return format(number.normalize(), "f")


def extract_numeric_claims(text: str) -> list[NumericClaim]:
    normalized_text = TIME_COLON_RE.sub(r"\1.\2", text)
    claims: list[NumericClaim] = []
    for match in NUMBER_RE.finditer(normalized_text):
        unit = match.group("unit")
        if unit:
            is_size_m = unit == "M" or (
                unit.casefold() == "m"
                and (
                    SIZE_CONTEXT_BEFORE_RE.search(
                        normalized_text[max(0, match.start() - 15) : match.start()]
                    )
                    or SIZE_CONTEXT_AFTER_RE.search(
                        normalized_text[match.end() : match.end() + 10]
                    )
                )
            )
            normalized_unit = (
                None
                if is_size_m
                else UNIT_ALIASES.get(unit.casefold(), unit.casefold())
            )
        else:
            normalized_unit = None
        currency = bool(match.group("currency") or match.group("currency_suffix"))
        for raw_number in (match.group("first"), match.group("second")):
            if raw_number is None:
                continue
            value = _normalize_number(raw_number)
            if value is not None:
                claims.append(NumericClaim(value, normalized_unit, currency))
    return claims


def verify_numeric_claims(
    answer: str, hits: list[Any], *, question: str = ""
) -> bool:
    """Require each numeric value and its unit/currency context to occur in evidence or question."""
    claims = extract_numeric_claims(answer)
    if not claims:
        return True

    context_claims: list[tuple[NumericClaim, str]] = []
    for hit in hits:
        chunk = hit.chunk if hasattr(hit, "chunk") else hit
        text = f"{chunk.get('title', '')}\n{chunk.get('text', '')}"
        chunk_type = str(chunk.get("type", ""))
        for claim in extract_numeric_claims(text):
            context_claims.append((claim, chunk_type))

    question_claims = extract_numeric_claims(question) if question else []

    for claim in claims:
        supported_in_context = any(
            context_claim.value == claim.value
            and context_claim.unit == claim.unit
            and (not claim.currency or chunk_type == "price")
            for context_claim, chunk_type in context_claims
        )
        supported_in_question = not claim.currency and any(
            q_claim.value == claim.value and q_claim.unit == claim.unit
            for q_claim in question_claims
        )
        if not (supported_in_context or supported_in_question):
            return False
    return True
