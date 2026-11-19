import re

SLANG_MAP = {
    "yg": "yang",
    "brp": "berapa",
    "sy": "saya",
    "aku": "saya",
    "min": "admin",
    "kak": "admin",
    "gan": "admin",
    "gak": "tidak",
    "ga": "tidak",
    "nggak": "tidak",
    "gk": "tidak",
    "tdk": "tidak",
    "krn": "karena",
    "utk": "untuk",
    "bwt": "buat",
    "dgn": "dengan",
    "sdh": "sudah",
    "udh": "sudah",
    "blm": "belum",
    "dlm": "dalam",
    "bisa": "bisa",
    "bs": "bisa",
    "ready": "tersedia",
    "stok": "stok",
    "ongkir": "ongkos kirim",
    "cod": "bayar di tempat",
    "tf": "transfer",
    "batalin": "batalkan",
    "cancel": "batalkan",
    "retur": "pengembalian",
    "refund": "pengembalian dana",
    "makasih": "terima kasih",
    "mksh": "terima kasih",
    "thx": "terima kasih"
}

def clean_text(text: str) -> str:
    if not isinstance(text, str):
        return ""
    text = text.lower().strip()
    text = re.sub(r"http\S+|www\S+", "", text)
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    words = [SLANG_MAP.get(word, word) for word in text.split()]
    return " ".join(words)