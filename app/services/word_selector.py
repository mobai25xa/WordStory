from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants import LEVEL_ORDER, LevelEnum, WordStatus
from app.models import UserWord, Word


@dataclass(slots=True)
class SelectedWord:
    word_id: UUID
    word: str
    pronunciation: str | None
    meanings: list[dict]
    is_new: bool
    current_familiarity: int


@dataclass(slots=True)
class WordSelectionResult:
    target_words: list[SelectedWord]
    new_words: list[SelectedWord]
    review_words: list[SelectedWord]
    scaffold_words: list[str]
    avoid_words: list[str]
    due_review_total: int

    @property
    def must_include_words(self) -> list[str]:
        return [item.word for item in self.target_words]


class WordSelector:
    def __init__(self, db: AsyncSession):
        self.db = db

    @staticmethod
    def _levels_up_to(level: LevelEnum) -> list[LevelEnum]:
        idx = LEVEL_ORDER.index(level)
        return LEVEL_ORDER[: idx + 1]

    @staticmethod
    def _levels_above(level: LevelEnum) -> list[LevelEnum]:
        idx = LEVEL_ORDER.index(level)
        return LEVEL_ORDER[idx + 1 :]

    @staticmethod
    def _build_selected_word(user_word: UserWord, word: Word, *, is_new: bool) -> SelectedWord:
        return SelectedWord(
            word_id=word.id,
            word=word.word,
            pronunciation=word.pronunciation,
            meanings=word.meanings or [],
            is_new=is_new,
            current_familiarity=user_word.familiarity,
        )

    async def select_words_for_story(
        self,
        user_id: UUID,
        level: LevelEnum,
        new_word_count: int = 6,
        include_review: bool = True,
        max_review_words: int = 4,
        exclude_word_ids: list[UUID] | None = None,
    ) -> WordSelectionResult:
        excluded = set(exclude_word_ids or [])
        current_levels = [item.value for item in self._levels_up_to(level)]

        stmt = (
            select(UserWord, Word)
            .join(Word, Word.id == UserWord.word_id)
            .where(UserWord.user_id == user_id, Word.level.in_(current_levels))
        )
        rows = (await self.db.execute(stmt)).all()

        mastered_rows: list[tuple[UserWord, Word]] = []
        due_review_rows: list[tuple[UserWord, Word]] = []
        learning_rows: list[tuple[UserWord, Word]] = []
        unknown_rows: list[tuple[UserWord, Word]] = []
        due_review_total = 0
        today = date.today()

        for user_word, word in rows:
            status = WordStatus(user_word.status)
            if status == WordStatus.MASTERED:
                if word.id in excluded:
                    continue
                mastered_rows.append((user_word, word))
            elif status in (WordStatus.LEARNING, WordStatus.REVIEWING):
                if user_word.next_review_date is not None and user_word.next_review_date <= today:
                    due_review_total += 1
                    if word.id in excluded:
                        continue
                    due_review_rows.append((user_word, word))
                else:
                    if word.id in excluded:
                        continue
                    learning_rows.append((user_word, word))
            else:
                if word.id in excluded:
                    continue
                unknown_rows.append((user_word, word))

        due_review_rows.sort(
            key=lambda row: (
                row[0].next_review_date or date.max,
                row[0].familiarity,
                row[1].frequency_rank if row[1].frequency_rank is not None else 10**9,
            )
        )
        unknown_rows.sort(
            key=lambda row: (
                row[1].frequency_rank if row[1].frequency_rank is not None else 10**9,
                row[1].word,
            )
        )
        learning_rows.sort(
            key=lambda row: (
                row[0].familiarity,
                row[1].frequency_rank if row[1].frequency_rank is not None else 10**9,
            )
        )
        mastered_rows.sort(
            key=lambda row: (
                row[1].frequency_rank if row[1].frequency_rank is not None else 10**9,
                row[1].word,
            )
        )

        safe_new_count = max(0, new_word_count)
        safe_review_count = max(0, max_review_words)

        selected_review_rows: list[tuple[UserWord, Word]] = []
        if include_review and safe_review_count > 0:
            selected_review_rows = due_review_rows[:safe_review_count]

        selected_new_rows = unknown_rows[:safe_new_count]
        if len(selected_new_rows) < safe_new_count:
            fallback_needed = safe_new_count - len(selected_new_rows)
            selected_new_rows.extend(learning_rows[:fallback_needed])

        new_words = [self._build_selected_word(user_word, word, is_new=True) for user_word, word in selected_new_rows]
        review_words = [
            self._build_selected_word(user_word, word, is_new=False) for user_word, word in selected_review_rows
        ]
        target_words = [*new_words, *review_words]

        scaffold_words = [word.word for _, word in mastered_rows[:200]]
        higher_levels = [item.value for item in self._levels_above(level)]
        avoid_words: list[str] = []
        if higher_levels:
            avoid_stmt = (
                select(Word.word)
                .where(Word.level.in_(higher_levels))
                .order_by(Word.frequency_rank.is_(None), Word.frequency_rank.asc(), Word.word.asc())
                .limit(500)
            )
            avoid_words = [row[0] for row in (await self.db.execute(avoid_stmt)).all()]

        return WordSelectionResult(
            target_words=target_words,
            new_words=new_words,
            review_words=review_words,
            scaffold_words=scaffold_words,
            avoid_words=avoid_words,
            due_review_total=due_review_total,
        )
