import os
import time
import json
import joblib
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends, Request
from fastapi.responses import JSONResponse
from fastapi.security import APIKeyHeader
from pydantic import BaseModel, Field
from .preprocess import clean_text

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env", override=True)

EXPECTED_API_KEY = os.getenv("AI_SERVICE_KEY") or "dev-secret-key"
MODEL_PATH = Path(os.getenv("INTENT_MODEL_PATH", BASE_DIR / "models" / "intent_model.joblib"))
LABELS_PATH = Path(os.getenv("INTENT_LABELS_PATH", BASE_DIR / "intent_labels.json"))

with open(LABELS_PATH, "r", encoding="utf-8") as f:
    LABEL_CONFIG = json.load(f)

CONFIDENCE_THRESHOLD = LABEL_CONFIG["confidence_threshold"]
FALLBACK_INTENT = LABEL_CONFIG["fallback_intent"]

INTENT_TO_GATEWAY_MAP = {
    "beli_eceran": "beli_eceran",
    "payment_info": "tanya_produk",
    "shipping_info": "tanya_produk",
    "payment_info": "tanya_produk",
    "shipping_info": "tanya_produk",
    "order_grosir": "order_grosir",
    "cancel_order": "tanya_produk",
    "complain_return": "tanya_produk",
    "tanya_product": "tanya_produk",
    "stock_check": "tanya_produk",
    "greeting_chitchat": "tanya_produk",
    "closure_chitchat": "tanya_produk",
    "out_of_scope": "lainnya",
}

STATIC_RESPONSES = {
    "payment_info": "Afitria Socks menyediakan berbagai metode pembayaran melalui Shopee, seperti QRIS, COD, SPayLater, transfer bank, SeaBank Bayar Instan, kartu kredit/debit, pembayaran tunai di mitra atau agen, dan debit instan. Silakan periksa halaman checkout Shopee untuk melihat metode pembayaran yang tersedia ya.",
    #"shipping_info": "Afitria Socks menyediakan pilihan pengiriman Hemat, Reguler, Same Day, dan Instant. Layanan Same Day dan Instant hanya tersedia untuk wilayah dalam jangkauan. Untuk melihat pilihan ekspedisi yang tersedia, silakan periksa bagian opsi pengiriman saat checkout Shopee.",
    "complain_return": "Kami mohon maaf atas ketidaknyamanan ini. Silakan hubungi tim layanan pelanggan Shopee untuk proses pengembalian atau komplain terkait pesanan Anda.",
    "cancel_order": "Untuk membatalkan pesanan, silakan lakukan melalui aplikasi Shopee di bagian 'Pesanan Saya' sebelum pesanan dikirim.",
    "greeting_chitchat": "Halo! Selamat datang di Afitria Socks. Ada yang bisa dibantu seputar informasi produk kaos kaki kami?",
    "closure_chitchat": "Terima kasih telah menghubungi Afitria Socks. Semoga hari Anda menyenangkan! Jika ada pertanyaan lain, jangan ragu untuk menghubungi kami kembali.",
}

app = FastAPI(
    title="Afitria Socks AI Service (A26-CS195)",
    version="1.0.0",
    description="Layanan Klasifikasi 10 Intent & Asisten Produk RAG"
)

model = joblib.load(MODEL_PATH) if MODEL_PATH.exists() else None

class PredictRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=300)

class PredictResponse(BaseModel):
    intent: str
    confidence: float

api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)

def verify_api_key(x_api_key: str = Depends(api_key_header)):
    if not x_api_key or x_api_key.strip() != EXPECTED_API_KEY.strip():
        raise HTTPException(status_code=401, detail="Invalid or missing X-API-Key")
    return x_api_key

def classify_internal_intent(text: str) -> tuple[str, float]:
    if model is None:
        raise HTTPException(status_code=503, detail="Intent model not loaded")

    cleaned = clean_text(text)
    if not cleaned:
        return FALLBACK_INTENT, 1.0

    probs = model.predict_proba([cleaned])[0]
    max_idx = probs.argmax()
    raw_intent = str(model.classes_[max_idx])
    confidence = float(probs[max_idx])

    if confidence < CONFIDENCE_THRESHOLD:
        raw_intent = FALLBACK_INTENT

    return raw_intent, confidence

@app.get("/health")
def health_check():
    if model is None:
        raise HTTPException(status_code=503, detail="Intent model not loaded")
    return {"status": "ok", "model_loaded": True, "version": "1.0.0"}

@app.post("/predict-intent", response_model=PredictResponse)
def predict_intent(payload: PredictRequest, api_key: str = Depends(verify_api_key)):
    raw_intent, confidence = classify_internal_intent(payload.text)

    gateway_intent = INTENT_TO_GATEWAY_MAP.get(raw_intent, "lainnya")

    return PredictResponse(
        intent=gateway_intent,
        confidence=round(confidence, 4)
    )

# Middleware untuk menangani intent statis sebelum memanggil endpoint /answer
@app.middleware("http")
async def short_circuit_static_intents(request: Request, call_next):
    if request.url.path == "/answer" and request.method == "POST":
        api_key = request.headers.get("X-API-Key", "").strip()
        if api_key == EXPECTED_API_KEY.strip():
            t0 = time.perf_counter()
            try:
                body = await request.json()
            except Exception:
                body = {}

            question = str(body.get("question", "")).strip()
            sub_intent = body.get("sub_intent")

            if not sub_intent and question and model is not None:
                sub_intent, _ = classify_internal_intent(question)

            if sub_intent in STATIC_RESPONSES:
                latency_ms = int(round((time.perf_counter() - t0) * 1000.0))
                return JSONResponse(
                    status_code=200,
                    content={
                        "answer": STATIC_RESPONSES[sub_intent],
                        "sources": [],
                        "grounded": False,
                        "latency_ms": latency_ms,
                    },
                )

    return await call_next(request)

from .rag.router import router as rag_router
app.include_router(rag_router, dependencies=[Depends(verify_api_key)])
