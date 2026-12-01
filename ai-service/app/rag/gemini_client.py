"""Wrapper around the official google-genai SDK for embeddings and chat."""

from __future__ import annotations

from collections import OrderedDict
import logging
import threading
import time
from typing import Sequence

import numpy as np
from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from .config import RAGConfig

logger = logging.getLogger(__name__)

EMBED_CACHE_MAXSIZE = 256


def _l2_normalize(vectors: np.ndarray) -> np.ndarray:
    arr = np.asarray(vectors, dtype=np.float32)
    if arr.ndim == 1:
        arr = arr.reshape(1, -1)
    norms = np.linalg.norm(arr, axis=1, keepdims=True)
    norms = np.where(norms == 0.0, 1.0, norms)
    return arr / norms


def _is_retryable_error(exc: Exception) -> bool:
    if isinstance(exc, genai_errors.APIError):
        code = getattr(exc, "code", None)
        if code is not None and (code == 429 or 500 <= int(code) < 600):
            return True
    msg = str(exc)
    return any(tok in msg for tok in ("429", "RESOURCE_EXHAUSTED", "500", "502", "503", "504"))


def _build_thinking_config(model_name: str) -> types.ThinkingConfig | None:
    lower = model_name.lower()
    if "2.5" in lower:
        return types.ThinkingConfig(thinking_budget=0)
    if any(tag in lower for tag in ("gemini-3", "gemini-4", "flash-latest")):
        try:
            return types.ThinkingConfig(thinking_level="minimal")
        except Exception:
            return types.ThinkingConfig(thinking_budget=0)
    return None


def _supports_task_type(model_name: str) -> bool:
    lower = model_name.lower()
    return "embedding-2" not in lower


def _no_retry_http_options() -> types.HttpOptions:
    """Disable google-genai internal tenacity retries so live /answer fails fast."""
    return types.HttpOptions(retry_options=types.HttpRetryOptions(attempts=1))


def _normalize_cache_key(text: str) -> str:
    return " ".join(text.strip().lower().split())


class GeminiClient:
    """Reusable Gemini API client for embedding and text generation."""

    def __init__(
        self,
        config: RAGConfig,
        client: genai.Client | None = None,
        *,
        disable_sdk_retry: bool = True,
        embed_cache_maxsize: int = EMBED_CACHE_MAXSIZE,
    ) -> None:
        self.config = config
        self.disable_sdk_retry = disable_sdk_retry
        self._embed_cache_maxsize = max(0, int(embed_cache_maxsize))
        self._embed_cache: OrderedDict[tuple[str, int, str, str], np.ndarray] = OrderedDict()
        self._embed_cache_lock = threading.Lock()
        self._embed_cache_hits = 0
        self._embed_cache_misses = 0

        if client is not None:
            self._client = client
        else:
            if not config.gemini_api_key:
                raise ValueError("GEMINI_API_KEY is not configured")
            client_kwargs: dict = {"api_key": config.gemini_api_key}
            if disable_sdk_retry:
                client_kwargs["http_options"] = _no_retry_http_options()
            self._client = genai.Client(**client_kwargs)

    def embed_cache_info(self) -> dict[str, int]:
        with self._embed_cache_lock:
            return {
                "hits": self._embed_cache_hits,
                "misses": self._embed_cache_misses,
                "currsize": len(self._embed_cache),
                "maxsize": self._embed_cache_maxsize,
            }

    def clear_embed_cache(self) -> None:
        with self._embed_cache_lock:
            self._embed_cache.clear()
            self._embed_cache_hits = 0
            self._embed_cache_misses = 0

    def embed(
        self,
        texts: str | Sequence[str],
        *,
        task_type: str = "RETRIEVAL_QUERY",
        output_dimensionality: int | None = None,
        model: str | None = None,
        max_retries: int = 0,
        base_delay_s: float = 1.0,
    ) -> np.ndarray:
        """Return L2-normalized float32 embeddings of shape (N, dim)."""
        is_single_query = isinstance(texts, str) and task_type == "RETRIEVAL_QUERY"
        if isinstance(texts, str):
            batch = [texts]
        else:
            batch = list(texts)
        if not batch:
            dim = output_dimensionality or self.config.embed_dim
            return np.empty((0, dim), dtype=np.float32)

        embed_model = model or self.config.embed_model
        dim = output_dimensionality or self.config.embed_dim

        cache_key: tuple[str, int, str, str] | None = None
        if is_single_query and self._embed_cache_maxsize > 0:
            cache_key = (embed_model, dim, task_type, _normalize_cache_key(batch[0]))
            with self._embed_cache_lock:
                cached = self._embed_cache.get(cache_key)
                if cached is not None:
                    self._embed_cache.move_to_end(cache_key)
                    self._embed_cache_hits += 1
                    return cached.copy()
                self._embed_cache_misses += 1

        cfg_kwargs: dict = {"output_dimensionality": dim}
        if task_type and _supports_task_type(embed_model):
            cfg_kwargs["task_type"] = task_type
        if self.disable_sdk_retry:
            cfg_kwargs["http_options"] = _no_retry_http_options()
        embed_config = types.EmbedContentConfig(**cfg_kwargs)

        attempt = 0
        while True:
            try:
                response = self._client.models.embed_content(
                    model=embed_model,
                    contents=batch,
                    config=embed_config,
                )
                vectors = [emb.values for emb in response.embeddings]
                normalized = _l2_normalize(np.asarray(vectors, dtype=np.float32))
                if cache_key is not None:
                    with self._embed_cache_lock:
                        self._embed_cache[cache_key] = normalized.copy()
                        self._embed_cache.move_to_end(cache_key)
                        while len(self._embed_cache) > self._embed_cache_maxsize:
                            self._embed_cache.popitem(last=False)
                return normalized
            except Exception as exc:
                if attempt >= max_retries or not _is_retryable_error(exc):
                    raise
                delay = base_delay_s * (2**attempt)
                logger.warning(
                    "Gemini embed retry %d/%d after %.1fs due to transient error: %s",
                    attempt + 1,
                    max_retries,
                    delay,
                    type(exc).__name__,
                )
                time.sleep(delay)
                attempt += 1

    def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        model: str | None = None,
        temperature: float | None = None,
        max_output_tokens: int | None = None,
    ) -> str:
        """Generate a short grounded answer using the configured Gemini chat model."""
        chat_model = model or self.config.chat_model
        temp = self.config.temperature if temperature is None else temperature
        max_tokens = (
            self.config.max_output_tokens
            if max_output_tokens is None
            else max_output_tokens
        )

        cfg_kwargs: dict = {
            "system_instruction": system_prompt,
            "temperature": temp,
            "max_output_tokens": max_tokens,
        }
        thinking_cfg = _build_thinking_config(chat_model)
        if thinking_cfg is not None:
            cfg_kwargs["thinking_config"] = thinking_cfg
        if self.disable_sdk_retry:
            cfg_kwargs["http_options"] = _no_retry_http_options()

        response = self._client.models.generate_content(
            model=chat_model,
            contents=user_prompt,
            config=types.GenerateContentConfig(**cfg_kwargs),
        )
        return (response.text or "").strip()
