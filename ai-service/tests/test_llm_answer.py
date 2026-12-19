"""Tests for Gemini answer generation and its grounded RAG request path."""

from __future__ import annotations

import os
import sys
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock

import faiss
import numpy as np
import pytest
from fastapi.testclient import TestClient

os.environ.setdefault("RAG_SKIP_WARMUP", "1")
AI_SERVICE_DIR = Path(__file__).resolve().parent.parent
if str(AI_SERVICE_DIR) not in sys.path:
    sys.path.insert(0, str(AI_SERVICE_DIR))

from app import main as main_module
from app.rag.config import RAGConfig
from app.rag.gemini_client import GeminiClient
from app.rag.router import RAGService, get_rag_service
from app.rag.store import VectorStore


@pytest.fixture
def client():
    with TestClient(main_module.app) as test_client:
        yield test_client
    main_module.app.dependency_overrides.clear()


def test_gemini_client_sends_prompts_and_returns_trimmed_answer():
    fake_sdk = MagicMock()
    fake_sdk.models.generate_content.return_value = SimpleNamespace(
        text="  Kaos kaki ini berbahan nilon.  "
    )
    config = RAGConfig(
        gemini_api_key="test-key",
        chat_model="gemini-test-model",
        temperature=0.1,
        max_output_tokens=80,
    )
    gemini = GeminiClient(config, client=fake_sdk)

    answer = gemini.generate("system rules", "retrieved context and question")

    assert answer == "Kaos kaki ini berbahan nilon."
    call = fake_sdk.models.generate_content.call_args
    assert call.kwargs["model"] == "gemini-test-model"
    assert call.kwargs["contents"] == "retrieved context and question"
    generation_config = call.kwargs["config"]
    assert generation_config.system_instruction == "system rules"
    assert generation_config.temperature == 0.1
    assert generation_config.max_output_tokens == 80
    assert generation_config.http_options.retry_options.attempts == 1


def test_answer_endpoint_passes_retrieved_context_to_llm_and_returns_sources(
    client: TestClient,
):
    chunks = [
        {
            "id": "fact-material",
            "type": "fact",
            "title": "Bahan produk",
            "url": "https://shopee.co.id/example",
            "text": "Kaos kaki Afitria Socks berbahan nilon.",
        },
        {
            "id": "fact-size",
            "type": "fact",
            "title": "Ukuran",
            "url": None,
            "text": "Ukuran M berbeda menurut varian.",
        },
    ]
    index = faiss.IndexFlatIP(3)
    index.add(
        np.array(
            [
                [1.0, 0.0, 0.0],
                [0.0, 1.0, 0.0],
            ],
            dtype=np.float32,
        )
    )
    store = VectorStore(index=index, chunks=chunks)
    fake_gemini = MagicMock()
    fake_gemini.embed.return_value = np.array([[1.0, 0.0, 0.0]], dtype=np.float32)
    fake_gemini.generate.return_value = "Kaos kaki Afitria Socks berbahan nilon."
    config = RAGConfig(
        gemini_api_key="test-key",
        top_k=1,
        min_score=0.66,
        timeout_s=2.2,
    )
    service = RAGService(config=config, store=store, gemini=fake_gemini)
    main_module.app.dependency_overrides[get_rag_service] = lambda: service

    response = client.post(
        "/answer",
        headers={"X-API-Key": main_module.EXPECTED_API_KEY},
        json={"question": "Jelaskan isi dokumen tentang produk."},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["answer"] == "Kaos kaki Afitria Socks berbahan nilon."
    assert body["grounded"] is True
    assert body["sources"] == [
        {
            "id": "fact-material",
            "title": "Bahan produk",
            "url": "https://shopee.co.id/example",
        }
    ]
    fake_gemini.embed.assert_called_once_with(
        "Jelaskan isi dokumen tentang produk.", task_type="RETRIEVAL_QUERY"
    )
    system_prompt, user_prompt = fake_gemini.generate.call_args.args
    assert system_prompt.strip()
    assert "[1] Bahan produk\nKaos kaki Afitria Socks berbahan nilon." in user_prompt
    assert user_prompt.endswith(
        "PERTANYAAN:\nJelaskan isi dokumen tentang produk."
    )
