import re
from Sastrawi.StopWordRemover.StopWordRemoverFactory import StopWordRemoverFactory
from Sastrawi.Stemmer.StemmerFactory import StemmerFactory

# Deklarasi stopwords
factory = StopWordRemoverFactory()
DEFAULT_STOPWORDS = set(factory.get_stop_words())

# Kata-kata yang ingin dipertahankan
KEEP_WORDS = {
    "tidak", "bukan", "belum", "jangan", "batal",
    "berapa", "apa", "gimana", "bagaimana", "kapan",
    "halo", "hai", "hi", "pagi", "siang", "sore", "malam",
    "ada", "kosong", "habis", "ready", "bisa", "mau", "mana"
}

CUSTOM_STOPWORDS = DEFAULT_STOPWORDS - KEEP_WORDS

# Pemetaan kata slang ke bentuk baku
SLANG_MAP = {
    "yg": "yang",
    "brp": "berapa",
    "sy": "saya",
    "aku": "saya",
    "min": "admin",
    "kak": "admin",
    "gan": "admin",
    "sis": "admin",
    "bro": "admin",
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
    "thx": "terima kasih",
    "hargany": "harganya",
    "kirimnya": "kirim",
    "pesanannya": "pesanan",
    "nyampe": "sampai",
    "sampe": "sampai",
    "kembalian": "kembalikan",
    "balikin": "kembalikan",
    "payment": "pembayaran"
}

# Inisialisasi stemmer
factory = StemmerFactory()
stemmer = factory.create_stemmer()

# Fungsi untuk membersihkan teks
def clean_text(text: str) -> str:
    if not isinstance(text, str):
        return ""
    text = text.lower().strip()
    text = re.sub(r"http\S+|www\S+", "", text)
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    words = [SLANG_MAP.get(word, word) for word in text.split()]
    words = [w for w in words if w not in CUSTOM_STOPWORDS]
    words = [stemmer.stem(word) for word in words]
    return " ".join(words)