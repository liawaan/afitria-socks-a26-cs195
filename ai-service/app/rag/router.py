"""FastAPI router for POST /answer (RAG product assistant)."""

from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager
import logging
import os
import time
from typing import Annotated

from fastapi import APIRouter, Depends, FastAPI, HTTPException
from google.genai import errors as genai_errors
from pydantic import BaseModel, Field, StringConstraints

from .config import RAGConfig
from .gemini_client import GeminiClient
from .normalize import normalize_query
from .prompt import FALLBACK_UNGROUNDED_ANSWER, SYSTEM_PROMPT, build_user_prompt
from .store import VectorStore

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


class RAGService:
    """Holds reusable FAISS vector store and Gemini client loaded once at startup."""

    def __init__(
        self,
        config: RAGConfig,
        store: VectorStore | None = None,
        gemini: GeminiClient | None = None,
    ) -> None:
        self.config = config
        self.store = store
        self.gemini = gemini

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
            logger.warning("GEMINI_API_KEY is empty; /answer will return 503")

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
    if service.store is None:
        raise HTTPException(status_code=503, detail="Vector store is not loaded")
    if service.gemini is None or not service.config.gemini_api_key:
        raise HTTPException(status_code=503, detail="GEMINI_API_KEY is not configured")

    t_req_start = time.perf_counter()

    async def _run_pipeline() -> AnswerResponse:
        embed_query = normalize_query(payload.question)
        t0 = time.perf_counter()
        query_vec = await asyncio.to_thread(
            service.gemini.embed,
            embed_query,
            task_type="RETRIEVAL_QUERY",
        )
        embed_ms = (time.perf_counter() - t0) * 1000.0

        t1 = time.perf_counter()
        hits = service.store.search(query_vec, top_k=service.config.top_k)
        search_ms = (time.perf_counter() - t1) * 1000.0
        top_score = hits[0].score if hits else 0.0

        if not hits or top_score < service.config.min_score:
            total_ms = int(round((time.perf_counter() - t_req_start) * 1000.0))
            logger.info(
                "rag_answer embed_ms=%.1f search_ms=%.1f llm_ms=0.0 top_score=%.4f grounded=False",
                embed_ms,
                search_ms,
                top_score,
            )
            return AnswerResponse(
                answer=FALLBACK_UNGROUNDED_ANSWER,
                sources=[],
                grounded=False,
                latency_ms=total_ms,
            )

        user_prompt = build_user_prompt(payload.question, hits)
        t2 = time.perf_counter()
        raw_answer = await asyncio.to_thread(
            service.gemini.generate,
            SYSTEM_PROMPT,
            user_prompt,
        )
        llm_ms = (time.perf_counter() - t2) * 1000.0

        answer_text = (raw_answer or "").strip() or FALLBACK_UNGROUNDED_ANSWER
        sources = [
            SourceItem(
                id=str(hit.chunk["id"]),
                title=str(hit.chunk["title"]),
                url=hit.chunk.get("url"),
            )
            for hit in hits
        ]
        total_ms = int(round((time.perf_counter() - t_req_start) * 1000.0))
        logger.info(
            "rag_answer embed_ms=%.1f search_ms=%.1f llm_ms=%.1f top_score=%.4f grounded=True",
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

    try:
        return await asyncio.wait_for(_run_pipeline(), timeout=service.config.timeout_s)
    except (asyncio.TimeoutError, TimeoutError):
        elapsed_ms = (time.perf_counter() - t_req_start) * 1000.0
        logger.warning(
            "rag_answer timeout after %.1fms (limit=%.2fs)",
            elapsed_ms,
            service.config.timeout_s,
        )
        raise HTTPException(status_code=504, detail="Gemini request timed out")
    except genai_errors.APIError as exc:
        elapsed_ms = (time.perf_counter() - t_req_start) * 1000.0
        code = getattr(exc, "code", None)
        logger.warning(
            "rag_answer upstream Gemini error (code=%s) after %.1fms",
            code,
            elapsed_ms,
        )
        raise HTTPException(status_code=503, detail="Upstream Gemini service error")
