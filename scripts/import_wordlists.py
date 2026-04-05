from __future__ import annotations

import argparse
import asyncio
import json
from pathlib import Path
from typing import Any

from sqlalchemy import select

from app.core.constants import LevelEnum
from app.database import SessionLocal
from app.models import Word

WORDLIST_DIR = Path(__file__).resolve().parents[1] / "app" / "data" / "wordlists"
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


async def _import_level(level: LevelEnum) -> tuple[int, int]:
    raw_entries = _load_word_entries(level)
    normalized_entries = [_normalize_entry(entry) for entry in raw_entries if str(entry.get("word", "")).strip()]
    if not normalized_entries:
        return 0, 0

    words = [item["word"] for item in normalized_entries]

    async with SessionLocal() as session:
        existing_stmt = select(Word.word).where(Word.level == level.value, Word.word.in_(words))
        existing_words = set((await session.scalars(existing_stmt)).all())

        new_records = [
            Word(
                word=item["word"],
                pronunciation=item["pronunciation"],
                meanings=item["meanings"],
                example_sentences=item["example_sentences"],
                level=level.value,
                frequency_rank=item["frequency_rank"],
                tags=item["tags"],
            )
            for item in normalized_entries
            if item["word"] not in existing_words
        ]

        if new_records:
            session.add_all(new_records)
            await session.commit()

    return len(new_records), len(normalized_entries)


async def _run(level: LevelEnum | None) -> None:
    levels = [level] if level is not None else list(WORDLIST_FILES.keys())
    total_inserted = 0
    total_seen = 0

    for item in levels:
        inserted, seen = await _import_level(item)
        total_inserted += inserted
        total_seen += seen
        print(f"[{item.value}] imported={inserted}, source_items={seen}")

    print(f"Done. imported={total_inserted}, source_items={total_seen}")


def _parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Import wordlists into WordStory database.")
    parser.add_argument(
        "--level",
        choices=[level.value for level in LevelEnum],
        help="Import one level only. Omit to import all levels.",
    )
    return parser.parse_args()


def main() -> None:
    args = _parse_args()
    level = LevelEnum(args.level) if args.level else None
    asyncio.run(_run(level))


if __name__ == "__main__":
    main()
