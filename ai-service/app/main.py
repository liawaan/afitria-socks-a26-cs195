import os
import json
import joblib
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends
from fastapi.security import APIKeyHeader
from pydantic import BaseModel, Field
from .preprocess import clean_text

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env", override=True)

EXPECTED_API_KEY = os.getenv("AI_SERVICE_KEY") or "dev-secret-key"
MODEL_PATH = Path(os.getenv("INTENT_MODEL_PATH", BASE_DIR / "models" / "baseline_model.joblib"))
LABELS_PATH = Path(os.getenv("INTENT_LABELS_PATH", BASE_DIR / "intent_labels.json"))

with open(LABELS_PATH, "r", encoding="utf-8") as f:
    LABEL_CONFIG = json.load(f)

CONFIDENCE_THRESHOLD = LABEL_CONFIG["confidence_threshold"]
FALLBACK_INTENT = LABEL_CONFIG["fallback_intent"]

# Mapping 10 label model internal ke 4 label kontrak API (docs/API-CONTRACT.md).
INTENT_10_TO_4: dict[str, str] = {
    "productfaq": "tanya_produk",
    "tanya_product": "tanya_produk",
    "tanya_produk": "tanya_produk",
    "stock_check": "tanya_produk",
    "shipping_info": "tanya_produk",
    "paymentfaq": "tanya_produk",
    "payment_info": "tanya_produk",
    "beli_eceran": "beli_eceran",
    "beli_partai": "order_grosir",
    "order_grosir": "order_grosir",
}


def map_intent_to_contract(raw_intent: str) -> str:
    return INTENT_10_TO_4.get(raw_intent.strip().lower(), "lainnya")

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

@app.get("/health")
def health_check():
    if model is None:
        raise HTTPException(status_code=503, detail="Intent model not loaded")
    return {"status": "ok", "model_loaded": True, "version": "1.0.0"}

@app.post("/predict-intent", response_model=PredictResponse)
def predict_intent(payload: PredictRequest, api_key: str = Depends(verify_api_key)):
    if model is None:
        raise HTTPException(status_code=503, detail="Intent model not loaded")

    cleaned = clean_text(payload.text)
    if not cleaned:
        predicted_intent = FALLBACK_INTENT
        confidence = 1.0
    else:
        probs = model.predict_proba([cleaned])[0]
        max_idx = probs.argmax()
        predicted_intent = str(model.classes_[max_idx])
        confidence = float(probs[max_idx])

        if confidence < CONFIDENCE_THRESHOLD:
            predicted_intent = FALLBACK_INTENT

    return PredictResponse(
        intent=map_intent_to_contract(predicted_intent),
        confidence=round(confidence, 4)
    )


from .rag.router import router as rag_router
app.include_router(rag_router, dependencies=[Depends(verify_api_key)])
