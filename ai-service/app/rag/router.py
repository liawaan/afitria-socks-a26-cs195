"""FastAPI router for POST /answer (RAG product assistant)."""

from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager
import json
import logging
import os
import re
import time
from typing import Annotated, Any

import httpx
from fastapi import APIRouter, Depends, FastAPI, HTTPException
from google.genai import errors as genai_errors
from pydantic import BaseModel, Field, StringConstraints

from .config import RAGConfig
from .faq import FAQCache
from .gemini_client import GeminiClient
from .normalize import normalize_query
from .number_verifier import verify_numeric_claims
from .prompt import FALLBACK_UNGROUNDED_ANSWER, SYSTEM_PROMPT, build_user_prompt
from .structured import retrieve_structured_answer
from .store import SearchHit, VectorStore

logger = logging.getLogger("uvicorn.error")


class AnswerRequest(BaseModel):
    question: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=400)
    ]


class SourceItem(BaseModel):
    id: str
    title: str
    url: str | None = None


class AnswerResponse(BaseModel):
    answer: str
    sources: list[SourceItem]
    grounded: bool
    latency_ms: int = Field(..., ge=0)
    handoff: bool = False
    clarify: bool = False


class RAGService:
    """Holds reusable FAISS vector store and Gemini client loaded once at startup."""

    def __init__(
        self,
        config: RAGConfig,
        store: VectorStore | None = None,
        gemini: GeminiClient | None = None,
        faq_cache: FAQCache | None = None,
    ) -> None:
        self.config = config
        self.store = store
        self.gemini = gemini
        if faq_cache is None:
            try:
                faq_cache = FAQCache.from_file(
                    ttl_seconds=config.faq_cache_ttl_s
                )
            except (OSError, json.JSONDecodeError, ValueError) as exc:
                logger.warning("RAG FAQ source unavailable: %s", exc)
                faq_cache = FAQCache([], ttl_seconds=config.faq_cache_ttl_s)
        self.faq_cache = faq_cache

    @classmethod
    def from_env(cls) -> "RAGService":
        config = RAGConfig.from_env()

        store: VectorStore | None = None
        try:
            store = VectorStore.load(config.index_path, config.chunks_path)
            logger.info(
                "RAG vector store loaded: %d chunks from %s",
                len(store.chunks),
                config.vector_store_dir,
            )
        except Exception as exc:
            logger.warning("RAG vector store unavailable at startup: %s", exc)

        gemini: GeminiClient | None = None
        if config.gemini_api_key:
            try:
                gemini = GeminiClient(config)
            except Exception as exc:
                logger.warning("RAG Gemini client unavailable at startup: %s", exc)
        else:
            logger.warning("GEMINI_API_KEY is empty; RAG L2 is disabled")

        return cls(config=config, store=store, gemini=gemini)

    async def warmup(self) -> None:
        """Warm up TLS/HTTP connections with 1 dummy embed + 1 dummy generate."""
        if self.gemini is None or not self.config.gemini_api_key:
            return
        t0 = time.perf_counter()
        try:
            await asyncio.to_thread(
                self.gemini.embed,
                "warmup",
                task_type="RETRIEVAL_QUERY",
            )
            await asyncio.to_thread(
                self.gemini.generate,
                "Balas OK.",
                "warmup",
                max_output_tokens=8,
            )
            elapsed_ms = (time.perf_counter() - t0) * 1000.0
            logger.info("RAG startup warm-up completed in %.1fms", elapsed_ms)
        except Exception as exc:
            logger.warning(
                "RAG startup warm-up failed (continuing startup): %s: %s",
                type(exc).__name__,
                exc,
            )


_default_service: RAGService | None = None


def get_rag_service() -> RAGService:
    global _default_service
    if _default_service is None:
        _default_service = RAGService.from_env()
    return _default_service


def set_rag_service(service: RAGService | None) -> None:
    """Replace the module-level RAGService (useful for testing)."""
    global _default_service
    _default_service = service


def _source_items(chunks: list[dict[str, Any]]) -> list[SourceItem]:
    return [
        SourceItem(
            id=str(chunk["id"]),
            title=str(chunk.get("title", "")),
            url=chunk.get("url"),
        )
        for chunk in chunks
        if chunk.get("id")
    ]


EXTRACTIVE_PREFIX = "Berdasarkan dokumentasi yang tersedia:\n"
EXTRACTIVE_MAX_CHARS = 400
INTERNAL_LINE_PREFIXES = (
    "kategori:",
    "sumber:",
    "topik terkait:",
    "informasi belum tersedia:",
)
DESC_HEADER_RE = re.compile(
    r"^\s*deskripsi\s*&\s*ukuran(?:\s*\(lanjutan\))?:\s*", re.IGNORECASE
)
UNAVAILABLE_INLINE_RE = re.compile(r"informasi\s+belum\s+tersedia:\s*", re.IGNORECASE)
SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+")


def _clean_extractive_snippet(chunk: dict[str, Any]) -> str:
    title = str(chunk.get("title", "")).split("//", 1)[0].strip()
    sentences: list[str] = []
    for raw_line in str(chunk.get("text", "")).splitlines():
        line = raw_line.strip()
        if not line:
            continue
        lower = line.casefold()
        if lower.startswith(INTERNAL_LINE_PREFIXES):
            continue
        if lower.startswith("produk:"):
            prod_val = line.split(":", 1)[1].split("//", 1)[0].strip()
            if title and prod_val.casefold() == title.casefold():
                continue
        line = DESC_HEADER_RE.sub("", line)
        line = UNAVAILABLE_INLINE_RE.sub("", line).strip()
        line = line.lstrip("-*• ").strip()
        if not line:
            continue
        for part in SENTENCE_SPLIT_RE.split(line):
            cleaned_part = part.strip()
            if cleaned_part:
                sentences.append(cleaned_part)
            if len(sentences) >= 2:
                break
        if len(sentences) >= 2:
            break

    if not sentences:
        return ""

    body = ""
    for sentence in sentences:
        if not body:
            body = sentence
        elif body.endswith((".", "!", "?")):
            body = f"{body} {sentence}"
        else:
            body = f"{body}; {sentence}"
    return f"{title}: {body}" if title else body


def _truncate_text(text: str, max_chars: int) -> str:
    if len(text) <= max_chars:
        return text
    cutoff = max(0, max_chars - 3)
    trimmed = text[:cutoff].rstrip()
    if " " in trimmed:
        trimmed = trimmed.rsplit(" ", 1)[0].rstrip(" ,;:-")
    return f"{trimmed}..."


def _extractive_response(
    hits: list[SearchHit], started_at: float, reason: str
) -> AnswerResponse:
    snippets: list[str] = []
    used_chunks: list[dict[str, Any]] = []
    budget = EXTRACTIVE_MAX_CHARS - len(EXTRACTIVE_PREFIX)

    for hit in hits:
        if hit.chunk.get("type") == "gap":
            continue
        snippet = _clean_extractive_snippet(hit.chunk)
        if not snippet:
            continue
        if not snippets:
            snippets.append(_truncate_text(snippet, budget))
            used_chunks.append(hit.chunk)
        else:
            candidate = "\n".join(snippets + [snippet])
            if len(candidate) <= budget:
                snippets.append(snippet)
                used_chunks.append(hit.chunk)
            break
        if len(snippets) >= 2:
            break

    if not snippets:
        logger.warning("rag_answer L3 unavailable (%s); escalating to handoff", reason)
        return AnswerResponse(
            answer=FALLBACK_UNGROUNDED_ANSWER,
            sources=[],
            grounded=False,
            latency_ms=int(round((time.perf_counter() - started_at) * 1000.0)),
            handoff=True,
        )
    logger.warning("rag_answer L3 extractive fallback (%s)", reason)
    return AnswerResponse(
        answer=EXTRACTIVE_PREFIX + "\n".join(snippets),
        sources=_source_items(used_chunks),
        grounded=True,
        latency_ms=int(round((time.perf_counter() - started_at) * 1000.0)),
    )


def _safe_context_hits(hits: list[SearchHit]) -> list[SearchHit]:
    safe_hits: list[SearchHit] = []
    for hit in hits:
        chunk = hit.chunk
        if chunk.get("type") == "price":
            continue
        safe_chunk = dict(chunk)
        if chunk.get("type") == "product":
            safe_chunk["text"] = "\n".join(
                line
                for line in str(chunk.get("text", "")).splitlines()
                if not line.lstrip().casefold().startswith(
                    ("harga eceran:", "terjual:", "stok:", "rating:")
                )
            )
        if str(safe_chunk.get("text", "")).strip():
            safe_hits.append(SearchHit(chunk=safe_chunk, score=hit.score))
    return safe_hits


@asynccontextmanager
async def rag_lifespan(_app: FastAPI):
    if os.getenv("RAG_SKIP_WARMUP", "").strip().lower() not in ("1", "true", "yes"):
        service = get_rag_service()
        await service.warmup()
    yield


router = APIRouter(tags=["rag"], lifespan=rag_lifespan)

# Eagerly load vector store and Gemini client once on router import (startup).
_default_service = RAGService.from_env()


@router.post(
    "/answer",
    response_model=AnswerResponse,
    response_model_exclude_none=True,
)
async def answer_question(
    payload: AnswerRequest,
    service: RAGService = Depends(get_rag_service),
) -> AnswerResponse:
    t_req_start = time.perf_counter()
    faq_answer = service.faq_cache.lookup(payload.question)
    if faq_answer is not None:
        logger.info("rag_answer level=L0 faq_match=true")
        return AnswerResponse(
            answer=faq_answer,
            sources=[],
            grounded=True,
            latency_ms=int(round((time.perf_counter() - t_req_start) * 1000.0)),
        )

    if service.store is None:
        raise HTTPException(status_code=503, detail="Vector store is not loaded")

    structured = retrieve_structured_answer(
        payload.question, service.store.chunks
    )
    if structured is not None:
        level = "L1" if structured.grounded or structured.clarify else "L4"
        logger.info(
            "rag_answer level=%s structured=true grounded=%s",
            level,
            structured.grounded,
        )
        return AnswerResponse(
            answer=structured.answer,
            sources=_source_items(structured.chunks),
            grounded=structured.grounded,
            latency_ms=int(round((time.perf_counter() - t_req_start) * 1000.0)),
            handoff=structured.handoff,
            clarify=structured.clarify,
        )

    if service.gemini is None or not service.config.gemini_api_key:
        raise HTTPException(status_code=503, detail="GEMINI_API_KEY is not configured")

    embed_query = normalize_query(payload.question)
    t0 = time.perf_counter()
    embed_budget_s = max(0.01, service.config.timeout_s - (t0 - t_req_start))
    try:
        query_vec = await asyncio.wait_for(
            asyncio.to_thread(
                service.gemini.embed,
                embed_query,
                task_type="RETRIEVAL_QUERY",
            ),
            timeout=embed_budget_s,
        )
    except (asyncio.TimeoutError, TimeoutError):
        elapsed_ms = (time.perf_counter() - t_req_start) * 1000.0
        logger.warning(
            "rag_answer embed timeout after %.1fms (limit=%.2fs); escalating to L4 handoff",
            elapsed_ms,
            service.config.timeout_s,
        )
        return AnswerResponse(
            answer=FALLBACK_UNGROUNDED_ANSWER,
            sources=[],
            grounded=False,
            latency_ms=int(round(elapsed_ms)),
            handoff=True,
        )
    except (
        genai_errors.APIError,
        OSError,
        ConnectionError,
        httpx.NetworkError,
        httpx.TimeoutException,
    ) as exc:
        elapsed_ms = (time.perf_counter() - t_req_start) * 1000.0
        code = getattr(exc, "code", None)
        logger.warning(
            "rag_answer embed error (%s, code=%s) after %.1fms; escalating to L4 handoff",
            type(exc).__name__,
            code,
            elapsed_ms,
        )
        return AnswerResponse(
            answer=FALLBACK_UNGROUNDED_ANSWER,
            sources=[],
            grounded=False,
            latency_ms=int(round(elapsed_ms)),
            handoff=True,
        )
    embed_ms = (time.perf_counter() - t0) * 1000.0

    t1 = time.perf_counter()
    hits = service.store.search(query_vec, top_k=service.config.top_k)
    search_ms = (time.perf_counter() - t1) * 1000.0
    top_score = hits[0].score if hits else 0.0

    if not hits or top_score < service.config.min_score:
        total_ms = int(round((time.perf_counter() - t_req_start) * 1000.0))
        logger.info(
            "rag_answer level=L4 embed_ms=%.1f search_ms=%.1f llm_ms=0.0 top_score=%.4f grounded=False",
            embed_ms,
            search_ms,
            top_score,
        )
        return AnswerResponse(
            answer=FALLBACK_UNGROUNDED_ANSWER,
            sources=[],
            grounded=False,
            latency_ms=total_ms,
            handoff=True,
        )

    context_hits = _safe_context_hits(hits)
    if not context_hits:
        return _extractive_response([], t_req_start, "no non-dynamic context")

    user_prompt = build_user_prompt(payload.question, context_hits)
    t2 = time.perf_counter()
    timeout_margin_s = min(0.1, service.config.timeout_s * 0.5)
    remaining_s = (
        service.config.timeout_s
        - (time.perf_counter() - t_req_start)
        - timeout_margin_s
    )
    if remaining_s <= 0:
        return _extractive_response(
            context_hits, t_req_start, "insufficient generation budget"
        )
    try:
        raw_answer = await asyncio.wait_for(
            asyncio.to_thread(
                service.gemini.generate,
                SYSTEM_PROMPT,
                user_prompt,
            ),
            timeout=remaining_s,
        )
    except (asyncio.TimeoutError, TimeoutError):
        return _extractive_response(
            context_hits, t_req_start, "generation timeout"
        )
    except genai_errors.APIError as exc:
        code = getattr(exc, "code", None)
        try:
            status_code = int(code)
        except (TypeError, ValueError):
            status_code = None
        if status_code != 429 and not (
            status_code is not None and 500 <= status_code < 600
        ):
            logger.error(
                "rag_answer non-recoverable Gemini generation error (code=%s)",
                code,
            )
            return AnswerResponse(
                answer=FALLBACK_UNGROUNDED_ANSWER,
                sources=[],
                grounded=False,
                latency_ms=int(round((time.perf_counter() - t_req_start) * 1000.0)),
                handoff=True,
            )
        return _extractive_response(
            context_hits, t_req_start, f"Gemini HTTP {status_code}"
        )
    except (
        OSError,
        ConnectionError,
        httpx.NetworkError,
        httpx.TimeoutException,
    ) as exc:
        return _extractive_response(
            context_hits, t_req_start, type(exc).__name__
        )
    llm_ms = (time.perf_counter() - t2) * 1000.0

    answer_text = (raw_answer or "").strip()
    if not answer_text:
        return _extractive_response(context_hits, t_req_start, "empty generation")
    if not verify_numeric_claims(answer_text, context_hits, question=payload.question):
        return _extractive_response(
            context_hits, t_req_start, "unsupported numeric claim"
        )

    sources = _source_items([hit.chunk for hit in context_hits])
    total_ms = int(round((time.perf_counter() - t_req_start) * 1000.0))
    logger.info(
        "rag_answer level=L2 embed_ms=%.1f search_ms=%.1f llm_ms=%.1f top_score=%.4f grounded=True",
        embed_ms,
        search_ms,
        llm_ms,
        top_score,
    )
    return AnswerResponse(
        answer=answer_text,
        sources=sources,
        grounded=True,
        latency_ms=total_ms,
    )
