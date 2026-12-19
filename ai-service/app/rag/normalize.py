"""Indonesian casual/slang query normalizer used before embedding retrieval.

Note: Only the embedding query is normalized; the original buyer message is still
passed verbatim to the LLM so tone and exact intent are preserved.
"""

from __future__ import annotations

import re

# Filler greetings/particles stripped only when other meaningful words remain.
_FILLER_TOKENS: set[str] = {
    "kak",
    "kakak",
    "min",
    "mimin",
    "sis",
    "gan",
    "bro",
    "bun",
    "bunda",
    "dong",
    "nih",
    "sih",
    "deh",
    "ya",
    "yah",
    "yaa",
}

# Token-level slang/abbreviation dictionary (lowercase exact word matches).
SLANG_MAP: dict[str, str] = {
    "item": "hitam",
    "itm": "hitam",
    "brp": "berapa",
    "brpa": "berapa",
    "uk": "ukuran",
    "ukr": "ukuran",
    "size": "ukuran",
    "sz": "ukuran",
    "thn": "tahun",
    "th": "tahun",
    "yg": "yang",
    "ga": "tidak",
    "gak": "tidak",
    "gk": "tidak",
    "ngga": "tidak",
    "nggak": "tidak",
    "enggak": "tidak",
    "tdk": "tidak",
    "g": "tidak",
    "pcs": "pasang",
    "psg": "pasang",
    "lusinan": "lusin",
    "lsn": "lusin",
    "tebel": "tebal",
    "ngirim": "pengiriman",
    "krm": "kirim",
    "aja": "saja",
    "aj": "saja",
    "hrg": "harga",
    "hrga": "harga",
    "bhn": "bahan",
    "pjg": "panjang",
    "wrn": "warna",
    "mtf": "motif",
    "utk": "untuk",
    "dgn": "dengan",
    "dg": "dengan",
    "sdh": "sudah",
    "udh": "sudah",
    "udah": "sudah",
    "blm": "belum",
    "bgt": "sangat",
    "banget": "sangat",
    "bbrp": "beberapa",
    "gmn": "bagaimana",
    "gimana": "bagaimana",
    "sklh": "sekolah",
    "kskaki": "kaos kaki",
    "kaoskaki": "kaos kaki",
}

# Match words (alphanumeric) while keeping punctuation/whitespace boundaries clean.
_WORD_RE = re.compile(r"[A-Za-z0-9]+")


def normalize_query(text: str) -> str:
    """Normalize Indonesian buyer slang/abbreviations for vector search embedding."""
    raw = text.strip()
    if not raw:
        return ""

    def _replace_word(match: re.Match[str]) -> str:
        word = match.group(0)
        lower = word.lower()
        if lower in SLANG_MAP:
            return SLANG_MAP[lower]
        return word

    replaced = _WORD_RE.sub(_replace_word, raw)

    # Drop standalone greeting/filler tokens only if content words remain.
    tokens = replaced.split()
    kept = [
        tok
        for tok in tokens
        if re.sub(r"^[^A-Za-z0-9]+|[^A-Za-z0-9]+$", "", tok).lower() not in _FILLER_TOKENS
    ]
    result = " ".join(kept if kept else tokens).strip()
    return result or raw
