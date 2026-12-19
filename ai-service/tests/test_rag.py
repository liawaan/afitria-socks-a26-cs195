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
from app.rag.faq import FAQCache
from app.rag.gemini_client import EMBED_CACHE_MAXSIZE, GeminiClient
from app.rag.normalize import normalize_query
from app.rag.number_verifier import verify_numeric_claims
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
    fake_gemini.generate.return_value = "Informasi dari konteks tersedia."

    cfg = RAGConfig(gemini_api_key="test-key", min_score=0.66, timeout_s=2.2)
    service = RAGService(config=cfg, store=store, gemini=fake_gemini)
    app.dependency_overrides[get_rag_service] = lambda: service

    original = "kak yg ada di etalase brp?"
    res = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": original},
    )
    assert res.status_code == 200
    assert fake_gemini.embed.call_args.args[0] == normalize_query(original)
    assert fake_gemini.embed.call_args.args[0] != original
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


def test_answer_below_threshold_skips_llm_and_escalates_to_handoff(client: TestClient):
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
    assert body["handoff"] is True
    assert isinstance(body["latency_ms"], int)
    fake_gemini.generate.assert_not_called()


def test_answer_embed_timeout_returns_l4_handoff_200(client: TestClient):
    store = _build_in_memory_store(dim=8)
    fake_gemini = MagicMock()

    def _slow_embed(*args, **kwargs):
        time.sleep(0.4)
        return _make_unit_vector(8, 0)

    fake_gemini.embed.side_effect = _slow_embed
    cfg = RAGConfig(gemini_api_key="test-key", min_score=0.66, timeout_s=0.12)
    service = RAGService(config=cfg, store=store, gemini=fake_gemini)
    app.dependency_overrides[get_rag_service] = lambda: service

    res = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": "Jelaskan informasi pada dokumen yang tersedia."},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["grounded"] is False
    assert body["handoff"] is True
    assert body["sources"] == []
    fake_gemini.generate.assert_not_called()


@pytest.mark.parametrize("status_code", [400, 429, 500])
def test_answer_embed_api_error_returns_l4_handoff_200(
    client: TestClient, status_code: int
):
    store = _build_in_memory_store(dim=8)
    fake_gemini = MagicMock()
    fake_gemini.embed.side_effect = genai_errors.APIError(
        status_code,
        {"error": {"code": status_code, "message": "embed failed"}},
    )
    cfg = RAGConfig(gemini_api_key="test-key", min_score=0.66, timeout_s=2.2)
    service = RAGService(config=cfg, store=store, gemini=fake_gemini)
    app.dependency_overrides[get_rag_service] = lambda: service

    res = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": "Jelaskan informasi pada dokumen yang tersedia."},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["grounded"] is False
    assert body["handoff"] is True
    assert body["sources"] == []
    fake_gemini.generate.assert_not_called()


def test_answer_outer_timeout_does_not_cancel_l3_extractive_fallback(
    client: TestClient,
):
    store = _build_in_memory_store(dim=8)
    original_search = store.search

    def _slightly_slow_search(*args, **kwargs):
        time.sleep(0.08)
        return original_search(*args, **kwargs)

    store.search = _slightly_slow_search  # type: ignore[method-assign]
    fake_gemini = MagicMock()

    def _near_budget_embed(*args, **kwargs):
        time.sleep(0.14)
        return _make_unit_vector(8, 0)

    fake_gemini.embed.side_effect = _near_budget_embed
    cfg = RAGConfig(gemini_api_key="test-key", min_score=0.66, timeout_s=0.18)
    service = RAGService(config=cfg, store=store, gemini=fake_gemini)
    app.dependency_overrides[get_rag_service] = lambda: service

    res = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": "Jelaskan informasi pada dokumen yang tersedia."},
    )
    assert res.status_code == 200
    assert res.json()["grounded"] is True
    fake_gemini.generate.assert_not_called()


def test_answer_gemini_timeout_uses_extractive_fallback(client: TestClient):
    store = _build_in_memory_store(dim=8)
    fake_gemini = MagicMock()
    fake_gemini.embed.return_value = _make_unit_vector(8, 0)

    def _slow_generate(*args, **kwargs):
        time.sleep(0.5)
        return "terlambat"

    fake_gemini.generate.side_effect = _slow_generate

    cfg = RAGConfig(gemini_api_key="test-key", min_score=0.66, timeout_s=0.25)
    service = RAGService(config=cfg, store=store, gemini=fake_gemini)
    app.dependency_overrides[get_rag_service] = lambda: service

    res = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": "Jelaskan informasi pada dokumen yang tersedia."},
    )
    assert res.status_code == 200
    assert res.json()["grounded"] is True
    assert "Berdasarkan dokumentasi yang tersedia" in res.json()["answer"]
    fake_gemini.generate.assert_called_once()


@pytest.mark.parametrize("status_code", [429, 500])
def test_answer_generation_error_uses_extractive_fallback(
    client: TestClient, status_code: int
):
    store = _build_in_memory_store(dim=8)
    fake_gemini = MagicMock()
    fake_gemini.embed.return_value = _make_unit_vector(8, 0)
    fake_gemini.generate.side_effect = genai_errors.APIError(
        status_code,
        {"error": {"code": status_code, "message": "upstream unavailable"}},
    )

    cfg = RAGConfig(gemini_api_key="test-key", min_score=0.66, timeout_s=2.2)
    service = RAGService(config=cfg, store=store, gemini=fake_gemini)
    app.dependency_overrides[get_rag_service] = lambda: service

    res = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": "Jelaskan informasi pada dokumen yang tersedia."},
    )
    assert res.status_code == 200
    assert res.json()["grounded"] is True
    assert "Berdasarkan dokumentasi yang tersedia" in res.json()["answer"]
    fake_gemini.generate.assert_called_once()


def test_l3_extractive_response_strips_internal_headers_gap_chunks_and_caps_length(
    client: TestClient,
):
    long_desc = " ".join(
        [
            "Kaos kaki ini terbuat dari bahan nilon spandex lembut yang nyaman dipakai harian.",
            "Panjang ukuran M sekitar 32 s/d 34 cm untuk pemakaian sehari-hari.",
            "Kalimat tambahan ketiga yang sangat panjang " + ("detail produk " * 40) + ".",
        ]
    )
    chunks = [
        {
            "id": "gap-ketebalan",
            "type": "gap",
            "title": "Informasi Belum Tersedia: Ketebalan",
            "text": "INFORMASI BELUM TERSEDIA: Ketebalan produk belum dicantumkan.\nTopik terkait: tebal",
        },
        {
            "id": "prod-999",
            "type": "product",
            "title": "Kaos Kaki Muslimah Hitam",
            "url": "https://shopee.co.id/999",
            "text": (
                "Produk: Kaos Kaki Muslimah Hitam\n"
                "Kategori: Fashion Muslim, Kaos Kaki\n"
                "Bahan: Nilon, Spandex\n"
                f"Deskripsi & ukuran: {long_desc}\n"
                "Topik terkait: nilon, hitam\n"
                "Sumber: Shopee"
            ),
        },
    ]
    index = faiss.IndexFlatIP(8)
    index.add(np.vstack([_make_unit_vector(8, 0), _make_unit_vector(8, 0)]))
    store = VectorStore(index=index, chunks=chunks)
    fake_gemini = MagicMock()
    fake_gemini.embed.return_value = _make_unit_vector(8, 0)
    fake_gemini.generate.side_effect = genai_errors.APIError(
        500, {"error": {"code": 500, "message": "upstream down"}}
    )
    service = RAGService(
        config=RAGConfig(gemini_api_key="test-key"),
        store=store,
        gemini=fake_gemini,
    )
    app.dependency_overrides[get_rag_service] = lambda: service

    res = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": "Jelaskan informasi produk ini."},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["grounded"] is True
    ans = body["answer"]
    assert "Berdasarkan dokumentasi yang tersedia" in ans
    assert "Kategori:" not in ans
    assert "Sumber:" not in ans
    assert "Topik terkait:" not in ans
    assert "INFORMASI BELUM TERSEDIA" not in ans
    assert len(ans) <= 400
    assert all(src["id"] != "gap-ketebalan" for src in body["sources"])


def test_l3_extractive_response_escalates_to_handoff_when_only_gap_chunks(
    client: TestClient,
):
    chunks = [
        {
            "id": "gap-ketebalan",
            "type": "gap",
            "title": "Informasi Belum Tersedia: Ketebalan",
            "text": "INFORMASI BELUM TERSEDIA: Ketebalan belum tersedia.",
        }
    ]
    index = faiss.IndexFlatIP(8)
    index.add(_make_unit_vector(8, 0))
    store = VectorStore(index=index, chunks=chunks)
    fake_gemini = MagicMock()
    fake_gemini.embed.return_value = _make_unit_vector(8, 0)
    fake_gemini.generate.side_effect = genai_errors.APIError(
        500, {"error": {"code": 500, "message": "upstream down"}}
    )
    service = RAGService(
        config=RAGConfig(gemini_api_key="test-key"),
        store=store,
        gemini=fake_gemini,
    )
    app.dependency_overrides[get_rag_service] = lambda: service

    res = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": "Jelaskan ketebalan produk ini."},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["grounded"] is False
    assert body["handoff"] is True
    assert "INFORMASI BELUM TERSEDIA" not in body["answer"]


def test_answer_non_recoverable_generation_error_escalates_to_handoff(
    client: TestClient,
):
    store = _build_in_memory_store(dim=8)
    fake_gemini = MagicMock()
    fake_gemini.embed.return_value = _make_unit_vector(8, 0)
    fake_gemini.generate.side_effect = genai_errors.APIError(
        400, {"error": {"code": 400, "message": "invalid request"}}
    )

    service = RAGService(
        config=RAGConfig(gemini_api_key="test-key"),
        store=store,
        gemini=fake_gemini,
    )
    app.dependency_overrides[get_rag_service] = lambda: service

    response = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": "Jelaskan informasi pada dokumen yang tersedia."},
    )

    assert response.status_code == 200
    assert response.json()["grounded"] is False
    assert response.json()["handoff"] is True
    fake_gemini.generate.assert_called_once()


def test_answer_l0_faq_is_normalized_cached_and_needs_no_vector_store(
    client: TestClient,
):
    now = [0.0]
    faq_cache = FAQCache(
        [
            {
                "question": "Di mana saya bisa membeli produk Afitria Socks?",
                "answer": "Produk tersedia di toko Shopee afitria89.",
            }
        ],
        ttl_seconds=5,
        clock=lambda: now[0],
    )
    service = RAGService(
        config=RAGConfig(gemini_api_key=""),
        store=None,
        gemini=None,
        faq_cache=faq_cache,
    )
    app.dependency_overrides[get_rag_service] = lambda: service
    headers = {"X-API-Key": EXPECTED_API_KEY}

    first = client.post(
        "/answer",
        headers=headers,
        json={"question": "DI MANA saya bisa membeli produk Afitria Socks!!!"},
    )
    second = client.post(
        "/answer",
        headers=headers,
        json={"question": "Di mana saya bisa membeli produk Afitria Socks?"},
    )

    assert first.status_code == second.status_code == 200
    assert first.json()["answer"] == "Produk tersedia di toko Shopee afitria89."
    assert faq_cache.cache_info() == {"hits": 1, "misses": 1, "size": 1}

    now[0] = 6.0
    expired = faq_cache.lookup("Di mana saya bisa membeli produk Afitria Socks?")
    assert expired == "Produk tersedia di toko Shopee afitria89."
    assert faq_cache.cache_info() == {"hits": 1, "misses": 2, "size": 1}


def test_faq_cache_reads_the_canonical_knowledge_file():
    faq_cache = FAQCache.from_file()

    answer = faq_cache.lookup("Di mana saya bisa membeli produk Afitria Socks?")

    assert answer == "Produk Afitria Socks dapat dibeli melalui toko Shopee afitria89."


def test_faq_cache_applies_normalize_query_for_slang_and_fillers():
    faq_cache = FAQCache(
        [
            {
                "question": "Bagaimana cara pesan grosir?",
                "answer": "Silakan isi form pemesanan grosir.",
            },
            {
                "question": "Berapa ukuran kaos kaki yang tersedia?",
                "answer": "Tersedia ukuran S, M, L, dan XL Long.",
            },
        ]
    )

    assert (
        faq_cache.lookup("kak, gmn cara pesan grosir ya?")
        == "Silakan isi form pemesanan grosir."
    )
    assert (
        faq_cache.lookup("min brp uk kaoskaki yg tersedia dong?")
        == "Tersedia ukuran S, M, L, dan XL Long."
    )


def test_faq_cache_reloads_file_on_mtime_change_after_ttl(tmp_path: Path):
    faq_file = tmp_path / "knowledge.json"
    faq_file.write_text(
        json.dumps(
            {
                "faq": [
                    {
                        "question": "Di mana saya bisa membeli produk Afitria Socks?",
                        "answer": "Jawaban versi 1.",
                    }
                ]
            }
        ),
        encoding="utf-8",
    )
    now = [0.0]
    faq_cache = FAQCache.from_file(faq_file, ttl_seconds=10, clock=lambda: now[0])

    assert (
        faq_cache.lookup("Di mana saya bisa membeli produk Afitria Socks?")
        == "Jawaban versi 1."
    )

    # Update file and bump mtime explicitly to avoid filesystem timestamp granularity issues.
    old_stat = faq_file.stat()
    faq_file.write_text(
        json.dumps(
            {
                "faq": [
                    {
                        "question": "Di mana saya bisa membeli produk Afitria Socks?",
                        "answer": "Jawaban versi 2.",
                    }
                ]
            }
        ),
        encoding="utf-8",
    )
    os.utime(
        faq_file,
        ns=(old_stat.st_atime_ns, old_stat.st_mtime_ns + 5_000_000_000),
    )

    # Still within TTL -> serves cached v1.
    now[0] = 5.0
    assert (
        faq_cache.lookup("Di mana saya bisa membeli produk Afitria Socks?")
        == "Jawaban versi 1."
    )

    # Past TTL -> detects mtime change, reloads file, returns v2.
    now[0] = 11.0
    assert (
        faq_cache.lookup("Di mana saya bisa membeli produk Afitria Socks?")
        == "Jawaban versi 2."
    )


def test_answer_l1_structured_size_skips_gemini(client: TestClient):
    chunks = [
        {
            "id": "prod-12345678",
            "type": "product",
            "title": "Kaos Kaki Afitria Muslimah Nylon Polos Hitam S-M-L-XL",
            "url": "https://shopee.co.id/example",
            "text": (
                "Produk: Kaos Kaki Afitria Muslimah Nylon Polos Hitam S-M-L-XL\n"
                "Bahan: Nilon, Spandex\n"
                "Deskripsi & ukuran:\n"
                "- Comp- M (bisa untuk SMP) 32 s/d 34 Cm"
            ),
        }
    ]
    index = faiss.IndexFlatIP(8)
    index.add(_make_unit_vector(8, 0))
    store = VectorStore(index=index, chunks=chunks)
    fake_gemini = MagicMock()
    service = RAGService(
        config=RAGConfig(gemini_api_key="test-key"),
        store=store,
        gemini=fake_gemini,
    )
    app.dependency_overrides[get_rag_service] = lambda: service

    response = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={
            "question": (
                "Kaos kaki Afitria muslimah nylon polos hitam ukuran M berapa cm?"
            )
        },
    )

    assert response.status_code == 200
    assert "32 s/d 34 Cm" in response.json()["answer"]
    assert response.json()["sources"][0]["id"] == "prod-12345678"
    fake_gemini.embed.assert_not_called()
    fake_gemini.generate.assert_not_called()

    material_response = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={
            "question": (
                "Kaos kaki Afitria muslimah nylon polos hitam bahannya apa?"
            )
        },
    )
    assert material_response.status_code == 200
    assert "Nilon, Spandex" in material_response.json()["answer"]
    fake_gemini.embed.assert_not_called()
    fake_gemini.generate.assert_not_called()


def test_ambiguous_structured_query_falls_back_to_rag(client: TestClient):
    fake_gemini = MagicMock()
    fake_gemini.embed.return_value = _make_unit_vector(8, 0)
    fake_gemini.generate.return_value = "Ukuran M panjangnya sekitar 32 s/d 34 cm."
    service = RAGService(
        config=RAGConfig(gemini_api_key="test-key"),
        store=_build_in_memory_store(dim=8),
        gemini=fake_gemini,
    )
    app.dependency_overrides[get_rag_service] = lambda: service

    response = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": "Ukuran M panjangnya berapa cm?"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["clarify"] is False
    assert body["grounded"] is True
    assert "32" in body["answer"]
    fake_gemini.embed.assert_called_once()
    fake_gemini.generate.assert_called_once()


def test_l1_structured_handles_sd_smp_12_pasang_and_school_material(client: TestClient):
    chunks = [
        {
            "id": "prod-28077586775",
            "type": "product",
            "title": "Afitria - 12 Pasang Kaos kaki Jempol Muslimah Nylon Polos Hitam S-M-L-XL long /spam",
            "url": "https://shopee.co.id/28077586775",
            "text": (
                "Produk: Afitria - 12 Pasang Kaos kaki Jempol Muslimah Nylon Polos Hitam\n"
                "Bahan: Nilon, Spandex\n"
                "Deskripsi & ukuran: KAOSKAKI JEMPOL POLOS\n"
                "- Comp- S (bisa untuk Sd) 27 s/d 28 Cm\n"
                "- Comp- M (bisa untuk Smp) 32 s/d 33 Cm\n"
                "- Comp- L (bisa untuk Sma) 36 s/d 37 Cm"
            ),
        },
        {
            "id": "prod-10547543713",
            "type": "product",
            "title": "PerPasang Kaos Kaki Jempol Nilon polos Tapak hitam muslimah Warna",
            "url": "https://shopee.co.id/10547543713",
            "text": (
                "Produk: PerPasang Kaos Kaki Jempol Nilon polos Tapak hitam muslimah Warna\n"
                "Bahan: Nilon, Spandex\n"
                "Deskripsi & ukuran:\n"
                "- Untuk dewasa Panjang antara 34 s/d 38cm"
            ),
        },
        {
            "id": "prod-17302811430",
            "type": "product",
            "title": "PerPasang kaos kaki Sekolah bahan katun PE SD SMP SMA",
            "url": "https://shopee.co.id/17302811430",
            "text": (
                "Produk: PerPasang kaos kaki Sekolah bahan katun PE SD SMP SMA\n"
                "Bahan: Katun Pe\n"
                "Deskripsi & ukuran: Kaos kaki sekolahan\n"
                "*Panjang SD +- 27 Cm - 29 Cm\n"
                "*Panjang SMP +- 32 Cm - 33 Cm\n"
                "*Panjang SMA +- 36 Cm - 38 Cm"
            ),
        },
        {
            "id": "prod-17402777877",
            "type": "product",
            "title": "12 PASANG KAOS KAKI SEKOLAH (PE)",
            "url": "https://shopee.co.id/17402777877",
            "text": (
                "Produk: 12 PASANG KAOS KAKI SEKOLAH (PE)\n"
                "Bahan: Katun Pe\n"
                "Deskripsi & ukuran: Kaos kaki sekolahan\n"
                "*Panjang TK +- 25-an Cm\n"
                "*Panjang SD +- 27 Cm - 29 Cm"
            ),
        },
        {
            "id": "prod-20272132607",
            "type": "product",
            "title": "Afitria - 12 Pasang Kaos kaki Jempol Nylon Polos Hitam & putih bisa untuk Sekolah //spam",
            "url": "https://shopee.co.id/20272132607",
            "text": (
                "Produk: Afitria - 12 Pasang Kaos kaki Jempol Nylon Polos Hitam & putih bisa untuk Sekolah\n"
                "Bahan: Nilon, Spandex\n"
                "Deskripsi & ukuran: - Comp- M 32 s/d 33 Cm"
            ),
        },
        {
            "id": "fact-bahan",
            "type": "fact",
            "title": "Fakta Toko: Bahan",
            "text": "Mayoritas produk berbahan nilon/nylon spandex; kaos kaki sekolah berbahan katun PE.",
        },
    ]
    index = faiss.IndexFlatIP(8)
    index.add(np.vstack([_make_unit_vector(8, i % 8) for i in range(len(chunks))]))
    store = VectorStore(index=index, chunks=chunks)
    fake_gemini = MagicMock()
    service = RAGService(
        config=RAGConfig(gemini_api_key="test-key"),
        store=store,
        gemini=fake_gemini,
    )
    app.dependency_overrides[get_rag_service] = lambda: service
    headers = {"X-API-Key": EXPECTED_API_KEY}

    # 1) 12 pasang muslimah hitam ukuran M -> resolves prod-28077586775 (not tie with PerPasang)
    res_m = client.post(
        "/answer",
        headers=headers,
        json={
            "question": "Kaos kaki jempol muslimah nylon polos hitam 12 pasang ukuran M panjangnya berapa cm?"
        },
    )
    assert res_m.status_code == 200
    assert res_m.json()["clarify"] is False
    assert res_m.json()["grounded"] is True
    assert "32 s/d 33 Cm" in res_m.json()["answer"]
    assert res_m.json()["sources"][0]["id"] == "prod-28077586775"

    # 2) SD dan SMP -> answers both sizes
    res_sd_smp = client.post(
        "/answer",
        headers=headers,
        json={
            "question": "Panjang kaos kaki sekolah katun PE untuk SD dan SMP berapa cm?"
        },
    )
    assert res_sd_smp.status_code == 200
    assert res_sd_smp.json()["clarify"] is False
    assert res_sd_smp.json()["grounded"] is True
    assert "27 Cm - 29 Cm" in res_sd_smp.json()["answer"]
    assert "32 Cm - 33 Cm" in res_sd_smp.json()["answer"]

    # 3) Kaos kaki sekolah 12 pasang bahannya apa? -> Katun Pe (not generic fact-bahan)
    res_school = client.post(
        "/answer",
        headers=headers,
        json={"question": "Kaos kaki sekolah 12 pasang bahannya apa?"},
    )
    assert res_school.status_code == 200
    assert res_school.json()["clarify"] is False
    assert res_school.json()["grounded"] is True
    assert "Katun Pe" in res_school.json()["answer"]
    assert res_school.json()["sources"][0]["id"] == "prod-17402777877"
    fake_gemini.embed.assert_not_called()


@pytest.mark.parametrize(
    "question",
    ["Berapa harga produk ini sekarang?", "Stok produk ini masih tersedia?"],
)
def test_dynamic_price_or_stock_query_is_not_answered_from_stale_snapshot(
    client: TestClient, question: str
):
    store = _build_in_memory_store(dim=8)
    fake_gemini = MagicMock()
    service = RAGService(
        config=RAGConfig(gemini_api_key="test-key"),
        store=store,
        gemini=fake_gemini,
    )
    app.dependency_overrides[get_rag_service] = lambda: service

    response = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": question},
    )

    assert response.status_code == 200
    assert response.json()["grounded"] is False
    assert response.json()["handoff"] is True
    assert "tidak memvalidasi kondisi terbaru" in response.json()["answer"]
    fake_gemini.embed.assert_not_called()
    fake_gemini.generate.assert_not_called()


@pytest.mark.parametrize(
    "question",
    [
        "Berapa harga tiket kereta api Jakarta ke Bandung?",
        "Harga emas hari ini berapa?",
    ],
)
def test_out_of_domain_price_query_is_not_intercepted_by_l1_handoff(
    client: TestClient, question: str
):
    store = _build_in_memory_store(dim=8)
    fake_gemini = MagicMock()
    # Orthogonal vector -> score 0.0 < min_score -> L2 handles it as out-of-scope,
    # NOT L1's "Harga dan stok dapat berubah... Shopee Afitria Socks".
    fake_gemini.embed.return_value = _make_unit_vector(8, 5)
    service = RAGService(
        config=RAGConfig(gemini_api_key="test-key", min_score=0.66),
        store=store,
        gemini=fake_gemini,
    )
    app.dependency_overrides[get_rag_service] = lambda: service

    response = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": question},
    )

    assert response.status_code == 200
    assert "tidak memvalidasi kondisi terbaru" not in response.json()["answer"]
    fake_gemini.embed.assert_called_once()
    fake_gemini.generate.assert_not_called()


def test_explanatory_material_query_uses_rag(client: TestClient):
    store = _build_in_memory_store(dim=8)
    fake_gemini = MagicMock()
    fake_gemini.embed.return_value = _make_unit_vector(8, 0)
    fake_gemini.generate.return_value = (
        "Dokumen hanya mencantumkan bahan nilon dan spandex."
    )
    service = RAGService(
        config=RAGConfig(gemini_api_key="test-key"),
        store=store,
        gemini=fake_gemini,
    )
    app.dependency_overrides[get_rag_service] = lambda: service

    response = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": "Apakah bahan ini terasa panas saat dipakai?"},
    )

    assert response.status_code == 200
    assert response.json()["answer"] == (
        "Dokumen hanya mencantumkan bahan nilon dan spandex."
    )
    fake_gemini.embed.assert_called_once()
    fake_gemini.generate.assert_called_once()


def test_number_verifier_normalizes_formats_and_units():
    evidence = [
        {
            "type": "price",
            "text": "- 12 Pasang Uk L: 68640 (asli 88000, -22%)",
        },
        {"type": "product", "text": "Ukuran M 32 s/d 34 cm"},
    ]

    assert verify_numeric_claims(
        "Harga Rp68,640 untuk 12 pasang. Ukuran M 32–34 cm.",
        evidence,
    )
    assert not verify_numeric_claims(
        "Harga Rp69,999 untuk 12 pasang. Ukuran M 32–34 cm.",
        evidence,
    )


def test_number_verifier_allows_question_numbers_time_formats_rupiah_and_size_m():
    # 1) Number from user question ("7 thn" / "7 tahun") should be allowed
    size_evidence = [
        {"type": "product", "text": "Comp- S (bisa untuk Sd) 27 s/d 28 Cm"}
    ]
    assert verify_numeric_claims(
        "Untuk anak umur 7 tahun cocok ukuran S dengan panjang 27-28 cm.",
        size_evidence,
        question="anak umur 7 thn cocok size apa",
    )

    # 2) Clock time format 08:00/16:00 should match 08.00/16.00
    hours_evidence = [
        {"type": "fact", "text": "Jam operasional Senin-Sabtu 08.00 sampai 16.00 WIB."}
    ]
    assert verify_numeric_claims(
        "Toko buka Senin-Sabtu pukul 08:00 - 16:00 WIB.",
        hours_evidence,
    )

    # 3) "rupiah" must be treated as currency (rejected when evidence is not type="price")
    non_price_evidence = [
        {"type": "product", "text": "Harga eceran 68640 untuk 12 pasang."}
    ]
    assert not verify_numeric_claims(
        "Harganya 68.640 rupiah untuk 12 pasang.",
        non_price_evidence,
    )
    price_evidence = [
        {"type": "price", "text": "12 Pasang Uk L: 68640"}
    ]
    assert verify_numeric_claims(
        "Harganya 68.640 rupiah untuk 12 pasang.",
        price_evidence,
    )

    # 4) Uppercase "M" (size M) after a number must not be parsed as unit "m" (meter)
    pack_evidence = [
        {"type": "product", "text": "Paket isi 12 untuk ukuran M panjang 32 s/d 33 cm."}
    ]
    assert verify_numeric_claims(
        "Tersedia paket 12 M dengan panjang 32-33 cm.",
        pack_evidence,
    )
    # Real meter unit is still caught when unsupported
    assert not verify_numeric_claims(
        "Panjangnya 12 meter.",
        pack_evidence,
    )


def test_answer_passes_user_question_numbers_to_number_verifier(client: TestClient):
    store = _build_in_memory_store(dim=8)
    fake_gemini = MagicMock()
    fake_gemini.embed.return_value = _make_unit_vector(8, 0)
    fake_gemini.generate.return_value = (
        "Untuk anak umur 7 tahun bisa lihat ukuran M dengan panjang 32-34 cm."
    )
    service = RAGService(
        config=RAGConfig(gemini_api_key="test-key"),
        store=store,
        gemini=fake_gemini,
    )
    app.dependency_overrides[get_rag_service] = lambda: service

    response = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": "anak umur 7 thn cocok size apa?"},
    )
    assert response.status_code == 200
    assert response.json()["answer"] == (
        "Untuk anak umur 7 tahun bisa lihat ukuran M dengan panjang 32-34 cm."
    )
    assert "Berdasarkan dokumentasi yang tersedia" not in response.json()["answer"]


def test_unsupported_numeric_generation_uses_extractive_context(
    client: TestClient,
):
    store = _build_in_memory_store(dim=8)
    fake_gemini = MagicMock()
    fake_gemini.embed.return_value = _make_unit_vector(8, 0)
    fake_gemini.generate.return_value = "Ukuran produk ini panjangnya 40 cm."
    service = RAGService(
        config=RAGConfig(gemini_api_key="test-key"),
        store=store,
        gemini=fake_gemini,
    )
    app.dependency_overrides[get_rag_service] = lambda: service

    response = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": "Jelaskan informasi pada dokumen produk ini."},
    )

    assert response.status_code == 200
    assert response.json()["grounded"] is True
    assert "40 cm" not in response.json()["answer"]
    assert "32 s/d 34 cm" in response.json()["answer"]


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
    res_no_key = client.post(
        "/answer", headers=headers, json={"question": "Jelaskan isi dokumen produk."}
    )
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
        json={"question": "Jelaskan informasi yang tersedia."},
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
        json={"question": "Jelaskan informasi yang tersedia."},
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


@pytest.mark.parametrize(
    "question",
    ["halo min", "terima kasih", "bisa bayar COD?"],
)
def test_static_middleware_returns_explicit_false_handoff_and_clarify(
    client: TestClient, question: str
):
    res = client.post(
        "/answer",
        headers={"X-API-Key": EXPECTED_API_KEY},
        json={"question": question},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["answer"].strip() != ""
    assert body["handoff"] is False
    assert body["clarify"] is False


def test_readme_has_no_git_conflict_markers():
    readme = (AI_SERVICE_DIR.parent / "README.md").read_text(encoding="utf-8")
    for line in readme.splitlines():
        assert not line.startswith(("<<<<<<<", "=======", ">>>>>>>")), f"Conflict marker found: {line}"


def test_intent_to_gateway_map_has_no_duplicate_keys():
    import ast

    source = (AI_SERVICE_DIR / "app" / "main.py").read_text(encoding="utf-8")
    tree = ast.parse(source)
    for node in tree.body:
        if isinstance(node, ast.Assign):
            for target in node.targets:
                if isinstance(target, ast.Name) and target.id == "INTENT_TO_GATEWAY_MAP":
                    assert isinstance(node.value, ast.Dict)
                    keys = [ast.literal_eval(k) for k in node.value.keys if k is not None]
                    assert len(keys) == len(set(keys)), f"Duplicate keys found: {keys}"
                    return
    pytest.fail("INTENT_TO_GATEWAY_MAP not found in app/main.py")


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
