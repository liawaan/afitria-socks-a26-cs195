"""Configuration for the RAG product assistant service."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from dotenv import load_dotenv

AI_SERVICE_DIR = Path(__file__).resolve().parent.parent.parent
REPO_ROOT = AI_SERVICE_DIR.parent

load_dotenv(AI_SERVICE_DIR / ".env", override=False)


def _get_int(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None or not raw.strip():
        return default
    return int(raw.strip())


def _get_float(name: str, default: float) -> float:
    raw = os.getenv(name)
    if raw is None or not raw.strip():
        return default
    return float(raw.strip())


@dataclass(frozen=True)
class RAGConfig:
    gemini_api_key: str
    chat_model: str = "gemini-3.5-flash-lite"
    embed_model: str = "gemini-embedding-001"
    embed_dim: int = 768
    top_k: int = 4
    min_score: float = 0.66
    timeout_s: float = 2.2
    temperature: float = 0.2
    max_output_tokens: int = 256
    faq_cache_ttl_s: int = 300
    vector_store_dir: Path = AI_SERVICE_DIR / "vector_store"

    @property
    def index_path(self) -> Path:
        return self.vector_store_dir / "index.faiss"

    @property
    def chunks_path(self) -> Path:
        return self.vector_store_dir / "chunks.json"

    @classmethod
    def from_env(cls) -> "RAGConfig":
        vector_dir_env = os.getenv("RAG_VECTOR_STORE_DIR", "").strip()
        vector_store_dir = (
            Path(vector_dir_env) if vector_dir_env else AI_SERVICE_DIR / "vector_store"
        )
        return cls(
            gemini_api_key=os.getenv("GEMINI_API_KEY", "").strip(),
            chat_model=os.getenv("GEMINI_CHAT_MODEL", "").strip()
            or "gemini-3.5-flash-lite",
            embed_model=os.getenv("GEMINI_EMBED_MODEL", "").strip()
            or "gemini-embedding-001",
            embed_dim=_get_int("GEMINI_EMBED_DIM", 768),
            top_k=_get_int("RAG_TOP_K", 4),
            min_score=_get_float("RAG_MIN_SCORE", 0.66),
            timeout_s=_get_float("RAG_TIMEOUT_S", 2.2),
            temperature=_get_float("RAG_TEMPERATURE", 0.2),
            max_output_tokens=_get_int("RAG_MAX_OUTPUT_TOKENS", 256),
            faq_cache_ttl_s=_get_int("RAG_FAQ_CACHE_TTL_S", 300),
            vector_store_dir=vector_store_dir,
        )
