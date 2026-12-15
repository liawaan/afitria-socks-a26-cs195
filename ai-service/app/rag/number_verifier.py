"""Conservative numeric-claim validation against retrieved context."""

from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
import re
from typing import Any


NUMBER_RE = re.compile(
    r"(?<![\w])(?P<currency>rp\s*)?"
    r"(?P<first>\d+(?:[.,]\d+)*)"
    r"(?:\s*(?:s/d|sampai|[-–])\s*(?P<second>\d+(?:[.,]\d+)*))?"
    r"(?:\s*(?P<unit>cm|mm|meter|m|pasang|psg|lusin|hari|jam|tahun|"
    r"%|persen|ulasan|produk|orang|varian))?"
    r"(?![\w])",
    re.IGNORECASE,
)

UNIT_ALIASES = {
    "psg": "pasang",
    "persen": "%",
    "meter": "m",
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
    claims: list[NumericClaim] = []
    for match in NUMBER_RE.finditer(text):
        unit = match.group("unit")
        normalized_unit = (
            UNIT_ALIASES.get(unit.casefold(), unit.casefold()) if unit else None
        )
        currency = bool(match.group("currency"))
        for raw_number in (match.group("first"), match.group("second")):
            if raw_number is None:
                continue
            value = _normalize_number(raw_number)
            if value is not None:
                claims.append(NumericClaim(value, normalized_unit, currency))
    return claims


def verify_numeric_claims(answer: str, hits: list[Any]) -> bool:
    """Require each numeric value and its unit/currency context to occur in evidence."""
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

    for claim in claims:
        supported = any(
            context_claim.value == claim.value
            and context_claim.unit == claim.unit
            and (not claim.currency or chunk_type == "price")
            for context_claim, chunk_type in context_claims
        )
        if not supported:
            return False
    return True
