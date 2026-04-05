from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants import LevelEnum
from app.models import Word

WORDLIST_DIR = Path(__file__).resolve().parents[1] / "data" / "wordlists"
WORDLIST_FILES: dict[LevelEnum, str] = {
    LevelEnum.ZHONGKAO: "zhongkao.json",
    LevelEnum.GAOKAO: "gaokao.json",
    LevelEnum.CET4: "cet4.json",
    LevelEnum.CET6: "cet6.json",
    LevelEnum.KAOYAN: "kaoyan.json",
}


def _load_word_entries(level: LevelEnum) -> list[dict[str, Any]]:
    path = WORDLIST_DIR / WORDLIST_FILES[level]
    if not path.exists():
        return []

    payload = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(payload, list):
        raise ValueError(f"Wordlist format invalid: {path}")

    return [entry for entry in payload if isinstance(entry, dict) and entry.get("word")]


def _normalize_entry(raw: dict[str, Any]) -> dict[str, Any]:
    word = str(raw.get("word", "")).strip().lower()
    pronunciation = raw.get("pronunciation")
    meanings = raw.get("meanings") if isinstance(raw.get("meanings"), list) else []
    examples = raw.get("example_sentences") if isinstance(raw.get("example_sentences"), list) else []
    tags = raw.get("tags") if isinstance(raw.get("tags"), list) else []
    frequency_rank_raw = raw.get("frequency_rank")
    frequency_rank = int(frequency_rank_raw) if isinstance(frequency_rank_raw, (int, float, str)) and str(frequency_rank_raw).isdigit() else None

    return {
        "word": word,
        "pronunciation": pronunciation if isinstance(pronunciation, str) else None,
        "meanings": meanings,
        "example_sentences": examples,
        "tags": [str(tag) for tag in tags],
        "frequency_rank": frequency_rank,
    }


class WordBootstrapService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def ensure_word_corpus(self) -> int:
        existing_total = int((await self.db.scalar(select(func.count()).select_from(Word))) or 0)
        if existing_total > 0:
            return 0

        new_records: list[Word] = []
        for level, filename in WORDLIST_FILES.items():
            path = WORDLIST_DIR / filename
            if not path.exists():
                continue

            raw_entries = _load_word_entries(level)
            for raw_entry in raw_entries:
                normalized = _normalize_entry(raw_entry)
                if not normalized["word"]:
                    continue

                new_records.append(
                    Word(
                        word=normalized["word"],
                        pronunciation=normalized["pronunciation"],
                        meanings=normalized["meanings"],
                        example_sentences=normalized["example_sentences"],
                        level=level.value,
                        frequency_rank=normalized["frequency_rank"],
                        tags=normalized["tags"],
                    )
                )

        if not new_records:
            return 0

        self.db.add_all(new_records)
        await self.db.commit()
        return len(new_records)
