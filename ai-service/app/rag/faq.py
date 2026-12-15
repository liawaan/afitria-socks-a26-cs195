"""Exact-match FAQ responses with a short-lived cache for static answers."""

from __future__ import annotations

from collections import OrderedDict
import json
from pathlib import Path
import re
import time
from typing import Callable


FAQ_PATH = Path(__file__).resolve().parents[3] / "knowledge" / "knowledge.json"
FAQ_LIMIT = 30


def normalize_faq_question(question: str) -> str:
    return " ".join(re.findall(r"[a-z0-9]+", question.casefold()))


class FAQCache:
    def __init__(
        self,
        entries: list[dict[str, str]],
        *,
        ttl_seconds: int = 300,
        max_entries: int = FAQ_LIMIT,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self.ttl_seconds = max(0, ttl_seconds)
        self.max_entries = max(0, max_entries)
        self._clock = clock
        self._answers: dict[str, str] = {}
        self._cache: OrderedDict[str, tuple[float, str]] = OrderedDict()
        self._hits = 0
        self._misses = 0

        for entry in entries[: self.max_entries]:
            question = normalize_faq_question(entry.get("question", ""))
            answer = entry.get("answer", "").strip()
            if question and answer:
                self._answers[question] = answer

    @classmethod
    def from_file(
        cls, path: Path = FAQ_PATH, *, ttl_seconds: int = 300
    ) -> "FAQCache":
        data = json.loads(path.read_text(encoding="utf-8"))
        entries = data.get("faq", [])
        if not isinstance(entries, list):
            raise ValueError("FAQ knowledge file must contain an faq list")
        valid_entries = [
            entry
            for entry in entries
            if isinstance(entry, dict)
            and isinstance(entry.get("question"), str)
            and isinstance(entry.get("answer"), str)
        ]
        return cls(valid_entries, ttl_seconds=ttl_seconds)

    def lookup(self, question: str) -> str | None:
        key = normalize_faq_question(question)
        if not key:
            return None

        now = self._clock()
        cached = self._cache.get(key)
        if cached is not None:
            created_at, answer = cached
            if now - created_at < self.ttl_seconds:
                self._hits += 1
                self._cache.move_to_end(key)
                return answer
            del self._cache[key]

        self._misses += 1
        answer = self._answers.get(key)
        if answer is None:
            return None

        if self.ttl_seconds > 0 and self.max_entries > 0:
            self._cache[key] = (now, answer)
            self._cache.move_to_end(key)
            while len(self._cache) > self.max_entries:
                self._cache.popitem(last=False)
        return answer

    def cache_info(self) -> dict[str, int]:
        return {"hits": self._hits, "misses": self._misses, "size": len(self._cache)}
