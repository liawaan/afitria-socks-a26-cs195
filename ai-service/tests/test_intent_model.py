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
        ("bahan kaos kaki ini nilon atau katun?", "tanya_produk"),
        ("warna abu-abu masih ready?", "tanya_produk"),
        ("ongkir dari Bekasi ke Bandung berapa?", "tanya_produk"),
        ("bisa bayar COD?", "tanya_produk"),
        ("tolong batalkan pesanan saya", "tanya_produk"),
        ("paket sampai tapi barangnya rusak", "tanya_produk"),
        ("halo min selamat siang", "tanya_produk"),
        ("rekomendasi tempat makan enak dong", "lainnya"),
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
            return np.array([[0.34, 0.30]])

    monkeypatch.setattr(main_module, "model", LowConfidenceModel())
    response = client.post(
        "/predict-intent",
        headers={"X-API-Key": main_module.EXPECTED_API_KEY},
        json={"text": "pertanyaan yang belum pasti"},
    )

    assert response.status_code == 200
    assert response.json() == {
        "intent": "lainnya",
        "intents": ["lainnya"],
        "sub_intents": ["out_of_scope"],
        "confidence": 0.34,
    }


def test_predict_intent_uses_best_sub_intent_below_multi_label_threshold(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
):
    class MediumConfidenceModel:
        classes_ = np.array(["tanya_product", "beli_eceran"])

        @staticmethod
        def predict_proba(_texts: list[str]) -> np.ndarray:
            return np.array([[0.52, 0.30]])

    monkeypatch.setattr(main_module, "model", MediumConfidenceModel())
    response = client.post(
        "/predict-intent",
        headers={"X-API-Key": main_module.EXPECTED_API_KEY},
        json={"text": "pertanyaan yang belum pasti"},
    )

    assert response.status_code == 200
    assert response.json() == {
        "intent": "tanya_produk",
        "intents": ["tanya_produk"],
        "sub_intents": ["tanya_product"],
        "confidence": 0.52,
    }


def test_predict_intent_returns_multiple_intents_above_threshold(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
):
    class MultiIntentModel:
        classes_ = np.array(["beli_eceran", "tanya_product", "out_of_scope"])

        @staticmethod
        def predict_proba(_texts: list[str]) -> np.ndarray:
            return np.array([[0.81, 0.72, 0.2]])

    monkeypatch.setattr(main_module, "model", MultiIntentModel())
    response = client.post(
        "/predict-intent",
        headers={"X-API-Key": main_module.EXPECTED_API_KEY},
        json={"text": "mau beli ini, bahannya apa?"},
    )

    assert response.status_code == 200
    assert response.json() == {
        "intent": "beli_eceran",
        "intents": ["beli_eceran", "tanya_produk"],
        "sub_intents": ["beli_eceran", "tanya_product"],
        "confidence": 0.81,
    }


def test_trained_model_returns_distinct_internal_intents_for_a_combined_query(
    client: TestClient,
):
    response = client.post(
        "/predict-intent",
        headers={"X-API-Key": main_module.EXPECTED_API_KEY},
        json={
            "text": (
                "saya ingin memesan grosir dalam jumlah banyak sekaligus "
                "menanyakan status pengiriman resi saya"
            )
        },
    )

    assert response.status_code == 200
    assert response.json()["intents"] == ["tanya_produk", "order_grosir"]
    assert response.json()["sub_intents"] == ["shipping_info", "order_grosir"]


def test_trained_model_returns_multiple_intents_for_purchase_and_product_question(
    client: TestClient,
):
    response = client.post(
        "/predict-intent",
        headers={"X-API-Key": main_module.EXPECTED_API_KEY},
        json={
            "text": (
                "saya mau beli kaos kaki hitam dua pasang, "
                "bahannya katun atau nilon?"
            )
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["intents"] == ["beli_eceran", "tanya_produk"]
    assert body["sub_intents"] == ["beli_eceran", "tanya_product"]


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
