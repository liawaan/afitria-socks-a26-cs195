"""FAISS vector store loader and cosine similarity retriever."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import faiss
import numpy as np


@dataclass(frozen=True)
class SearchHit:
    chunk: dict[str, Any]
    score: float


class VectorStore:
    """In-memory FAISS IndexFlatIP store paired with chunks metadata."""

    def __init__(self, index: faiss.Index, chunks: list[dict[str, Any]]) -> None:
        if index.ntotal != len(chunks):
            raise ValueError(
                f"FAISS index size ({index.ntotal}) does not match chunks count ({len(chunks)})"
            )
        self.index = index
        self.chunks = chunks

    @classmethod
    def load(cls, index_path: Path, chunks_path: Path) -> "VectorStore":
        if not index_path.exists():
            raise FileNotFoundError(f"FAISS index not found: {index_path}")
        if not chunks_path.exists():
            raise FileNotFoundError(f"Chunks file not found: {chunks_path}")

        index = faiss.read_index(str(index_path))
        with open(chunks_path, "r", encoding="utf-8") as f:
            chunks = json.load(f)
        if not isinstance(chunks, list):
            raise ValueError("chunks.json must contain a JSON list")
        return cls(index=index, chunks=chunks)

    def search(self, query_vector: np.ndarray, top_k: int = 4) -> list[SearchHit]:
        """Search top-k nearest chunks by cosine similarity (inner product on L2-normalized vectors)."""
        if not self.chunks or top_k <= 0:
            return []

        vec = np.asarray(query_vector, dtype=np.float32)
        if vec.ndim == 1:
            vec = vec.reshape(1, -1)
        vec = np.ascontiguousarray(vec)
        faiss.normalize_L2(vec)

        k = min(top_k, len(self.chunks))
        scores, indices = self.index.search(vec, k)

        hits: list[SearchHit] = []
        for score, idx in zip(scores[0], indices[0]):
            if idx < 0 or idx >= len(self.chunks):
                continue
            hits.append(SearchHit(chunk=self.chunks[int(idx)], score=float(score)))
        return hits
