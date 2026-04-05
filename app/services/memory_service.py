from __future__ import annotations

from datetime import UTC, date, datetime, timedelta
from uuid import UUID

from sqlalchemy import and_, case, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants import LevelEnum, WordStatus
from app.core.exceptions import NotFoundError
from app.core.sm2 import calculate_sm2
from app.models import UserWord, Word


class MemoryService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def update_word_memory(self, user_id: UUID, word_id: UUID, quality: int) -> UserWord:
        stmt = select(UserWord).where(UserWord.user_id == user_id, UserWord.word_id == word_id)
        user_word = (await self.db.scalars(stmt)).first()
        if user_word is None:
            raise NotFoundError("User word record not found")

        result = calculate_sm2(
            quality=quality,
            current_ease_factor=user_word.ease_factor,
            current_interval=user_word.interval_days,
            current_repetitions=user_word.repetitions,
            current_familiarity=user_word.familiarity,
        )

        now = datetime.now(UTC)
        if user_word.first_seen_at is None:
            user_word.first_seen_at = now

        user_word.ease_factor = result.ease_factor
        user_word.interval_days = result.interval_days
        user_word.repetitions = result.repetitions
        user_word.familiarity = result.familiarity
        user_word.next_review_date = result.next_review_date
        user_word.status = result.status.value
        user_word.last_seen_at = now
        user_word.last_reviewed_at = now
        user_word.times_seen += 1
        if quality >= 3:
            user_word.times_correct += 1
        else:
            user_word.times_wrong += 1

        await self.db.commit()
        await self.db.refresh(user_word)
        return user_word

    async def batch_update_from_reading(
        self,
        user_id: UUID,
        word_ratings: list[dict],
    ) -> list[UserWord]:
        updated: list[UserWord] = []
        for rating in word_ratings:
            raw_word_id = rating.get("word_id")
            quality = int(rating.get("quality", 0))
            if raw_word_id is None:
                continue

            try:
                parsed_word_id = UUID(str(raw_word_id))
            except ValueError:
                continue

            updated_word = await self.update_word_memory(
                user_id=user_id,
                word_id=parsed_word_id,
                quality=quality,
            )
            updated.append(updated_word)
        return updated

    async def get_due_words(
        self,
        user_id: UUID,
        level: LevelEnum | None = None,
        limit: int = 50,
    ) -> list[UserWord]:
        safe_limit = max(1, min(limit, 200))
        stmt = (
            select(UserWord)
            .join(Word, Word.id == UserWord.word_id)
            .where(
                UserWord.user_id == user_id,
                UserWord.status.in_([WordStatus.LEARNING.value, WordStatus.REVIEWING.value]),
                UserWord.next_review_date.is_not(None),
                UserWord.next_review_date <= date.today(),
            )
            .order_by(UserWord.next_review_date.asc(), UserWord.familiarity.asc())
            .limit(safe_limit)
        )
        if level is not None:
            stmt = stmt.where(Word.level == level.value)

        return list((await self.db.scalars(stmt)).all())

    async def get_word_stats(self, user_id: UUID, level: LevelEnum | None = None) -> dict[str, int]:
        today = date.today()
        tomorrow = today + timedelta(days=1)
        review_statuses = (WordStatus.LEARNING.value, WordStatus.REVIEWING.value)

        stmt = (
            select(
                func.count(UserWord.id).label("total"),
                func.sum(case((UserWord.status == WordStatus.MASTERED.value, 1), else_=0)).label("mastered"),
                func.sum(case((UserWord.status == WordStatus.REVIEWING.value, 1), else_=0)).label("reviewing"),
                func.sum(case((UserWord.status == WordStatus.LEARNING.value, 1), else_=0)).label("learning"),
                func.sum(case((UserWord.status == WordStatus.UNKNOWN.value, 1), else_=0)).label("unknown"),
                func.sum(
                    case(
                        (
                            and_(
                                UserWord.status.in_(review_statuses),
                                UserWord.next_review_date.is_not(None),
                                UserWord.next_review_date <= today,
                            ),
                            1,
                        ),
                        else_=0,
                    )
                ).label("due_today"),
                func.sum(
                    case(
                        (
                            and_(
                                UserWord.status.in_(review_statuses),
                                UserWord.next_review_date == tomorrow,
                            ),
                            1,
                        ),
                        else_=0,
                    )
                ).label("due_tomorrow"),
            )
            .select_from(UserWord)
            .join(Word, Word.id == UserWord.word_id)
            .where(UserWord.user_id == user_id)
        )
        if level is not None:
            stmt = stmt.where(Word.level == level.value)

        row = (await self.db.execute(stmt)).one()
        return {
            "total": int(row.total or 0),
            "mastered": int(row.mastered or 0),
            "reviewing": int(row.reviewing or 0),
            "learning": int(row.learning or 0),
            "unknown": int(row.unknown or 0),
            "due_today": int(row.due_today or 0),
            "due_tomorrow": int(row.due_tomorrow or 0),
        }
