"""Tests for the trained intent classifier and its HTTP endpoint."""

from __future__ import annotations

import os
import sys
from pathlib import Path

import numpy as np
import pytest
from fastapi.testclient import TestClient

os.environ.setdefault("RAG_SKIP_WARMUP", "1")
AI_SERVICE_DIR = Path(__file__).resolve().parent.parent
if str(AI_SERVICE_DIR) not in sys.path:
    sys.path.insert(0, str(AI_SERVICE_DIR))

from app import main as main_module


@pytest.fixture
def client():
    with TestClient(main_module.app) as test_client:
        yield test_client
    main_module.app.dependency_overrides.clear()


@pytest.mark.parametrize(
    ("text", "expected_intent"),
    [
        ("mau beli kaos kaki hitam 2 pasang dong", "beli_eceran"),
        ("bisa order grosir atau partai besar?", "order_grosir"),
        ("bahan kaos kaki ini nilon atau katun?", "tanya_product"),
        ("warna abu-abu masih ready?", "stock_check"),
        ("ongkir dari Bekasi ke Bandung berapa?", "shipping_info"),
        ("bisa bayar COD?", "payment_info"),
        ("tolong batalkan pesanan saya", "cancel_order"),
        ("paket sampai tapi barangnya rusak", "complain_return"),
        ("halo min selamat siang", "greeting_chitchat"),
        ("rekomendasi tempat makan enak dong", "out_of_scope"),
    ],
)
def test_trained_model_predicts_representative_intent(
    client: TestClient, text: str, expected_intent: str
):
    assert main_module.model is not None

    response = client.post(
        "/predict-intent",
        headers={"X-API-Key": main_module.EXPECTED_API_KEY},
        json={"text": text},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["intent"] == expected_intent
    assert 0.65 <= body["confidence"] <= 1.0


def test_predict_intent_uses_fallback_when_confidence_is_below_threshold(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
):
    class LowConfidenceModel:
        classes_ = np.array(["tanya_product", "beli_eceran"])

        @staticmethod
        def predict_proba(_texts: list[str]) -> np.ndarray:
            return np.array([[0.64, 0.36]])

    monkeypatch.setattr(main_module, "model", LowConfidenceModel())
    response = client.post(
        "/predict-intent",
        headers={"X-API-Key": main_module.EXPECTED_API_KEY},
        json={"text": "pertanyaan yang belum pasti"},
    )

    assert response.status_code == 200
    assert response.json() == {"intent": "OutOfScope", "confidence": 0.64}


def test_predict_intent_requires_api_key(client: TestClient):
    response = client.post("/predict-intent", json={"text": "bahannya apa?"})

    assert response.status_code == 401


def test_predict_intent_rejects_text_over_model_input_limit(client: TestClient):
    response = client.post(
        "/predict-intent",
        headers={"X-API-Key": main_module.EXPECTED_API_KEY},
        json={"text": "a" * 301},
    )

    assert response.status_code == 422
