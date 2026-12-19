"""Unit tests for Afitria Socks RAG pipeline and POST /answer endpoint (Gemini mocked)."""

from __future__ import annotations

import csv
import json
import os
import sys
import time
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock

import faiss
import numpy as np
import pytest
from fastapi.testclient import TestClient
from google.genai import errors as genai_errors

os.environ["RAG_SKIP_WARMUP"] = "1"
AI_SERVICE_DIR = Path(__file__).resolve().parent.parent
if str(AI_SERVICE_DIR) not in sys.path:
    sys.path.insert(0, str(AI_SERVICE_DIR))

import ingest
from app.main import EXPECTED_API_KEY, app
from app.rag.config import RAGConfig
from app.rag.gemini_client import EMBED_CACHE_MAXSIZE, GeminiClient
from app.rag.normalize import normalize_query
from app.rag.router import RAGService, get_rag_service
from app.rag.store import VectorStore


def _make_unit_vector(dim: int, hot_index: int) -> np.ndarray:
    vec = np.zeros((1, dim), dtype=np.float32)
    vec[0, hot_index] = 1.0
    return vec


def _build_in_memory_store(dim: int = 8) -> VectorStore:
    chunks = [
        {
            "id": "prod-101",
            "type": "product",
            "title": "Afitria Kaos Kaki Jempol Muslimah Hitam",
            "url": "https://shopee.co.id/example-101",
            "text": "Produk: Afitria Kaos Kaki Jempol Muslimah Hitam\nBahan: Nilon, Spandex\nUkuran M: 32 s/d 34 cm",
        },
        {
            "id": "fact-bahan",
            "type": "fact",
            "title": "Fakta Toko: Bahan",
            "text": "Kaos kaki Afitria Socks berbahan nilon.",
        },
    ]
    index = faiss.IndexFlatIP(dim)
    matrix = np.vstack([_make_unit_vector(dim, 0), _make_unit_vector(dim, 1)])
    index.add(matrix)
    return VectorStore(index=index, chunks=chunks)


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_ingest_real_data_chunk_counts_and_filters():
    with open(ingest.DEFAULT_PRODUCTS_CSV, encoding="utf-8", newline="") as f:
        expected_product_ids = {
            (r.get("id_produk") or "").strip()
            for r in csv.DictReader(f)
            if (r.get("id_produk") or "").strip()
            and (r.get("id_produk") or "").strip() not in ingest.EXCLUDED_PRODUCT_IDS
        }
    with open(ingest.DEFAULT_DETAILS_CSV, encoding="utf-8", newline="") as f:
        expected_detail_ids = {
            (r.get("id_produk") or "").strip()
            for r in csv.DictReader(f)
            if (r.get("id_produk") or "").strip()
            and (r.get("id_produk") or "").strip() not in ingest.EXCLUDED_PRODUCT_IDS
        }
    knowledge = json.loads(ingest.DEFAULT_KNOWLEDGE_JSON.read_text(encoding="utf-8"))
    expected_fact_count = len(knowledge.get("facts", [])) + len(ingest.EXTRA_FACTS)
    expected_gap_count = sum(
        1
        for g in knowledge.get("gaps", [])
        if str(g["id"]).strip() not in ingest.OBSOLETE_GAP_IDS
    )

    chunks = ingest.build_chunks()
    counts: dict[str, int] = {}
    for c in chunks:
        counts[c["type"]] = counts.get(c["type"], 0) + 1

    product_chunks = [c for c in chunks if c["type"] == "product"]
    price_chunks = [c for c in chunks if c["type"] == "price"]

    actual_product_ids = {
        c["id"].removeprefix("prod-").split("-p")[0] for c in product_chunks
    }
    actual_price_ids = {
        c["id"].removeprefix("price-").split("-p")[0] for c in price_chunks
    }

    assert actual_product_ids == expected_product_ids
    assert actual_price_ids == expected_detail_ids
    assert counts["product"] >= len(expected_product_ids)
    assert counts["price"] >= len(expected_detail_ids)
    assert counts["fact"] == expected_fact_count
    assert counts["gap"] == expected_gap_count
    assert len(chunks) == sum(counts.values())

    ids = {c["id"] for c in chunks}
    # Gift product excluded from both product and price chunks.
    assert "prod-22100396680" not in ids
    assert "price-22100396680" not in ids
    # Obsolete gap-ukuran-cm replaced by fact-ukuran-cm.
    assert "gap-ukuran-cm" not in ids
    assert "fact-ukuran-cm" in ids
    fact_cm = next(c for c in chunks if c["id"] == "fact-ukuran-cm")
    assert "Ukuran yang terdokumentasi di etalase" in fact_cm["text"]
    assert "28–33 cm" in fact_cm["text"] and "34–38 cm" in fact_cm["text"]
    fact_bahan = next(c for c in chunks if c["id"] == "fact-bahan")
    assert "Mayoritas produk berbahan nilon/nylon spandex; kaos kaki sekolah berbahan katun PE." in fact_bahan["text"]

    # Compact price chunks should stay around <= 1200 chars (tiny tolerance for header).
    assert max(len(c["text"]) for c in price_chunks) <= 1250


def test_ingest_uses_clean_deskripsi_groups_prices_and_writes_store(tmp_path: Path):
    products_csv = tmp_path / "products.csv"
    products_csv.write_text(
        "id_produk,nama_produk,url,kategori,bahan,harga_min,harga_max,stok,terjual,rating,total_ulasan,deskripsi,clean_deskripsi,info_pengiriman\n"
        '123,Kaos Kaki Test //nilonjari/spamseo,https://shopee.co.id/123,Kaos Kaki,Nilon,Rp30.000,Rp80.000,100,50,4.9,20,"BASA_BASI_MENTAH","Comp- M 32 s/d 34 Cm","Senin-Sabtu"\n',
        encoding="utf-8",
    )
    details_csv = tmp_path / "details.csv"
    details_csv.write_text(
        "id_produk,variasi,harga_asli,diskon,harga_diskon\n"
        '123,"12 Pasang Hitam Uk M,Tdk Merincikan Warna","Rp84,000",0.22,"Rp65,520"\n'
        '123,"12 Pasang Hitam Uk L","Rp88,000",0.22,"Rp68,640"\n'
        '123,"6 Pasang Hitam Uk XL","","","Rp0"\n',
        encoding="utf-8",
    )
    knowledge_json = tmp_path / "knowledge.json"
    knowledge_json.write_text(
        '{"facts":[{"id":"bahan","keywords":["nilon"],"answer":"Berbahan nilon.","source":"Shopee"}],'
        '"gaps":[{"id":"ketebalan","keywords":["tebal"],"answer":"Ketebalan belum ada."},'
        '{"id":"ukuran-cm","keywords":["cm"],"answer":"Obsolete gap."}]}',
        encoding="utf-8",
    )

    fake_gemini = MagicMock()
    fake_gemini.embed.side_effect = lambda texts, **kwargs: np.ones(
        (len(texts), 8), dtype=np.float32
    )

    out_dir = tmp_path / "vector_store"
    summary = ingest.run_ingest(
        products_csv=products_csv,
        details_csv=details_csv,
        knowledge_json=knowledge_json,
        output_dir=out_dir,
        gemini_client=fake_gemini,
    )

    assert summary["counts"] == {"product": 1, "price": 1, "fact": 2, "gap": 1}
    assert summary["dim"] == 8

    store = VectorStore.load(out_dir / "index.faiss", out_dir / "chunks.json")
    assert len(store.chunks) == 5

    prod_chunk = next(c for c in store.chunks if c["id"] == "prod-123")
    assert "Comp- M 32 s/d 34 Cm" in prod_chunk["text"]
    assert "BASA_BASI_MENTAH" not in prod_chunk["text"]

    price_chunks = [c for c in store.chunks if c["type"] == "price"]
    assert len(price_chunks) == 1
    assert "spamseo" not in price_chunks[0]["text"]
    assert "Tdk Merincikan Warna" not in price_chunks[0]["text"]
    assert "12 Pasang Hitam Uk M: Rp65,520 (asli Rp84,000, -22%)" in price_chunks[0]["text"]
    assert "12 Pasang Hitam Uk L: Rp68,640 (asli Rp88,000, -22%)" in price_chunks[0]["text"]
    assert "6 Pasang Hitam Uk XL: belum tersedia" in price_chunks[0]["text"]


def test_ingest_splits_large_price_chunk_by_pack_size(tmp_path: Path):
    details_csv = tmp_path / "details.csv"
    lines = ["id_produk,variasi,harga_asli,diskon,harga_diskon"]
    for i in range(15):
        lines.append(f'999,"12 Pasang Muslimah Polos Warna Varian-{i:02d} Uk L","Rp95,000",0.25,"Rp71,250"')
    for i in range(15):
        lines.append(f'999,"6 Pasang Muslimah Polos Warna Varian-{i:02d} Uk M","Rp55,000",0.20,"Rp44,000"')
    details_csv.write_text("\n".join(lines) + "\n", encoding="utf-8")

    products_by_id = {"999": {"nama_produk": "Kaos Kaki Banyak Varian", "url": "https://shopee.co.id/999"}}
    price_chunks = ingest.load_price_chunks(details_csv, products_by_id, max_chars=1200)
    assert len(price_chunks) >= 2
    assert price_chunks[0]["id"] == "price-999"
    assert price_chunks[1]["id"] == "price-999-p2"
    assert all(len(c["text"]) <= 1250 for c in price_chunks)


def test_gemini_client_lru_cache_and_disabled_sdk_retry():
    fake_sdk = MagicMock()
    fake_sdk.models.embed_content.return_value = SimpleNamespace(
        embeddings=[SimpleNamespace(values=[1.0, 0.0, 0.0, 0.0])]
    )
    fake_sdk.models.generate_content.return_value = SimpleNamespace(text="Jawaban singkat.")

    cfg = RAGConfig(gemini_api_key="test-key", embed_dim=4)
    gc = GeminiClient(cfg, client=fake_sdk, disable_sdk_retry=True)
    assert gc.embed_cache_info()["maxsize"] == EMBED_CACHE_MAXSIZE == 256

    v1 = gc.embed("Bahannya apa?", task_type="RETRIEVAL_QUERY")
    v2 = gc.embed("  bahannya   apa?  ", task_type="RETRIEVAL_QUERY")
    assert np.allclose(v1, v2)
    assert fake_sdk.models.embed_content.call_count == 1
    info = gc.embed_cache_info()
    assert info["hits"] == 1 and info["misses"] == 1 and info["currsize"] == 1

    # Verify SDK internal retry is disabled (attempts == 1).
    embed_cfg = fake_sdk.models.embed_content.call_args.kwargs["config"]
    assert embed_cfg.http_options.retry_options.attempts == 1

    out = gc.generate("sys", "user")
    assert out == "Jawaban singkat."
    gen_cfg = fake_sdk.models.generate_content.call_args.kwargs["config"]
    assert gen_cfg.http_options.retry_options.attempts == 1


def test_normalize_query_slang_and_fillers():
    assert normalize_query("harga yg 12 pcs item uk M brp?") == "harga yang 12 pasang hitam ukuran M berapa?"
    assert normalize_query("anak umur 7 thn cocok size apa") == "anak umur 7 tahun cocok ukuran apa"
    assert normalize_query("bahannya panas ga?") == "bahannya panas tidak?"
    assert normalize_query("minggu ngirim gak?") == "minggu pengiriman tidak?"
    assert normalize_query("tebel ga kak?") == "tebal tidak"
    assert normalize_query("beli lusinan brp?") == "beli lusin berapa?"
    assert normalize_query("kak ukuran L brp cm") == "ukuran L berapa cm"
    # Word boundaries: words containing substrings like 'hitam' or 'ukuran' stay intact.
    assert normalize_query("kaos kaki hitam ukuran L") == "kaos kaki hitam ukuran L"
    # Filler-only text falls back safely instead of returning empty.
    assert normalize_query("kak") == "kak"


def test_answer_normalizes_for_embedding_but_sends_original_to_llm(client: TestClient):
    store = _build_in_memory_store(dim=8)
    fake_gemini = MagicMock()
    fake_gemini.embed.return_value = _make_unit_vector(8, 0)
    fake_gemini.generate.return_value = "Harga 12 pasang hitam ukuran M Rp65,520."

    cfg = RAGConfig(gemini_api_key="test-key", min_score=0.66, timeout_s=2.2)
    service = RAGService(config=cfg, store=store, gemini=fake_gemini)
    app.dependency_overrides[get_rag_service] = lambda: service

    original = "harga yg 12 pcs item uk M brp?"
    res = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": original},
    )
    assert res.status_code == 200
    assert fake_gemini.embed.call_args.args[0] == "harga yang 12 pasang hitam ukuran M berapa?"
    user_prompt = fake_gemini.generate.call_args.args[1]
    assert original in user_prompt


def test_rag_timeout_s_configurable_with_default_2_2(monkeypatch):
    monkeypatch.delenv("RAG_TIMEOUT_S", raising=False)
    assert RAGConfig.from_env().timeout_s == 2.2
    monkeypatch.setenv("RAG_TIMEOUT_S", "3.5")
    assert RAGConfig.from_env().timeout_s == 3.5


def test_answer_without_or_invalid_key_returns_401(client: TestClient):
    res_missing = client.post("/answer", json={"question": "bahannya apa?"})
    assert res_missing.status_code == 401

    res_wrong = client.post(
        "/answer",
        headers={"X-API-Key": "wrong-key"},
        json={"question": "bahannya apa?"},
    )
    assert res_wrong.status_code == 401


def test_answer_validation_errors_return_422(client: TestClient):
    headers = {"X-API-Key": EXPECTED_API_KEY}

    res_long = client.post("/answer", headers=headers, json={"question": "a" * 401})
    assert res_long.status_code == 422

    res_empty = client.post("/answer", headers=headers, json={"question": "   "})
    assert res_empty.status_code == 422


def test_answer_below_threshold_skips_llm_and_returns_ungrounded(client: TestClient):
    store = _build_in_memory_store(dim=8)
    fake_gemini = MagicMock()
    # Orthogonal vector to stored hot_index 0 and 1 -> score == 0.0 < 0.66.
    fake_gemini.embed.return_value = _make_unit_vector(8, 5)
    fake_gemini.generate.return_value = "SHOULD NOT BE CALLED"

    cfg = RAGConfig(gemini_api_key="test-key", min_score=0.66, timeout_s=2.2)
    service = RAGService(config=cfg, store=store, gemini=fake_gemini)
    app.dependency_overrides[get_rag_service] = lambda: service

    res = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": "cuaca besok gimana?"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["grounded"] is False
    assert body["sources"] == []
    assert body["answer"].strip() != ""
    assert isinstance(body["latency_ms"], int)
    fake_gemini.generate.assert_not_called()


def test_answer_gemini_timeout_returns_504(client: TestClient):
    store = _build_in_memory_store(dim=8)
    fake_gemini = MagicMock()
    fake_gemini.embed.return_value = _make_unit_vector(8, 0)

    def _slow_generate(*args, **kwargs):
        time.sleep(0.25)
        return "terlambat"

    fake_gemini.generate.side_effect = _slow_generate

    cfg = RAGConfig(gemini_api_key="test-key", min_score=0.66, timeout_s=0.05)
    service = RAGService(config=cfg, store=store, gemini=fake_gemini)
    app.dependency_overrides[get_rag_service] = lambda: service

    res = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": "bahannya apa?"},
    )
    assert res.status_code == 504


def test_answer_upstream_gemini_error_fails_fast_with_503(client: TestClient):
    store = _build_in_memory_store(dim=8)
    fake_gemini = MagicMock()
    fake_gemini.embed.side_effect = genai_errors.APIError(
        429, {"error": {"code": 429, "message": "rate limited"}}
    )

    cfg = RAGConfig(gemini_api_key="test-key", min_score=0.66, timeout_s=2.2)
    service = RAGService(config=cfg, store=store, gemini=fake_gemini)
    app.dependency_overrides[get_rag_service] = lambda: service

    res = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": "bahannya apa?"},
    )
    assert res.status_code == 503


def test_answer_missing_store_or_api_key_returns_503(client: TestClient):
    headers = {"X-API-Key": EXPECTED_API_KEY}

    # Missing vector store.
    cfg_ok = RAGConfig(gemini_api_key="test-key")
    app.dependency_overrides[get_rag_service] = lambda: RAGService(
        config=cfg_ok, store=None, gemini=MagicMock()
    )
    res_no_store = client.post("/answer", headers=headers, json={"question": "bahannya apa?"})
    assert res_no_store.status_code == 503

    # Missing GEMINI_API_KEY.
    cfg_no_key = RAGConfig(gemini_api_key="")
    app.dependency_overrides[get_rag_service] = lambda: RAGService(
        config=cfg_no_key, store=_build_in_memory_store(dim=8), gemini=None
    )
    res_no_key = client.post("/answer", headers=headers, json={"question": "bahannya apa?"})
    assert res_no_key.status_code == 503


def test_answer_200_always_returns_non_empty_answer_and_sources(client: TestClient):
    store = _build_in_memory_store(dim=8)
    fake_gemini = MagicMock()
    fake_gemini.embed.return_value = _make_unit_vector(8, 0)
    fake_gemini.generate.return_value = "Kaos kaki ini berbahan nilon dan spandex."

    cfg = RAGConfig(gemini_api_key="test-key", min_score=0.66, timeout_s=2.2)
    service = RAGService(config=cfg, store=store, gemini=fake_gemini)
    app.dependency_overrides[get_rag_service] = lambda: service

    res = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": "bahannya apa?"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["answer"] == "Kaos kaki ini berbahan nilon dan spandex."
    assert body["grounded"] is True
    assert len(body["sources"]) >= 1
    assert body["sources"][0]["id"] == "prod-101"
    assert body["sources"][0]["url"] == "https://shopee.co.id/example-101"
    assert body["latency_ms"] >= 0

    # Even if LLM returns empty text, 200 response must still return a non-empty answer.
    fake_gemini.generate.return_value = "   "
    res_empty_llm = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": "bahannya apa?"},
    )
    assert res_empty_llm.status_code == 200
    assert res_empty_llm.json()["answer"].strip() != ""


@pytest.mark.anyio
async def test_warmup_errors_are_swallowed():
    fake_gemini = MagicMock()
    fake_gemini.embed.side_effect = RuntimeError("simulated network error")
    cfg = RAGConfig(gemini_api_key="test-key")
    service = RAGService(config=cfg, store=_build_in_memory_store(dim=8), gemini=fake_gemini)
    # Must not raise even when Gemini fails during startup warm-up.
    await service.warmup()


def test_existing_health_and_predict_intent_still_work(client: TestClient):
    res_health = client.get("/health")
    assert res_health.status_code == 200
    assert res_health.json()["status"] == "ok"

    res_intent = client.post(
        "/predict-intent",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"text": "bahannya apa?"},
    )
    assert res_intent.status_code == 200
    data = res_intent.json()
    assert "intent" in data and "confidence" in data
