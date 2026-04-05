from __future__ import annotations

import json
from datetime import date, timedelta
from typing import Any
from uuid import UUID

from sqlalchemy import and_, case, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants import LEVEL_ORDER, LevelEnum, WordStatus
from app.core.exceptions import NotFoundError
from app.models import UserWord, Word
from app.schemas.word import (
    InitUserWordsResponse,
    UserWordBrief,
    UserWordDetailResponse,
    UserWordListResponse,
    UserWordStatsResponse,
    WordBrief,
    WordDetail,
    WordListResponse,
)
from app.services.word_bootstrap_service import WordBootstrapService


class WordService:
    def __init__(self, db: AsyncSession):
        self.db = db

    @staticmethod
    def _normalize_pagination(page: int, page_size: int) -> tuple[int, int]:
        normalized_page = max(page, 1)
        normalized_size = max(1, min(page_size, 200))
        return normalized_page, normalized_size

    @staticmethod
    def _levels_up_to(level: LevelEnum) -> list[LevelEnum]:
        idx = LEVEL_ORDER.index(level)
        return LEVEL_ORDER[: idx + 1]

    async def get_words_by_level(
        self,
        level: LevelEnum,
        page: int = 1,
        page_size: int = 50,
    ) -> WordListResponse:
        page, page_size = self._normalize_pagination(page, page_size)

        total_stmt = select(func.count()).select_from(Word).where(Word.level == level.value)
        total = int((await self.db.scalar(total_stmt)) or 0)

        stmt = (
            select(Word)
            .where(Word.level == level.value)
            .order_by(Word.frequency_rank.is_(None), Word.frequency_rank.asc(), Word.word.asc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        words = list((await self.db.scalars(stmt)).all())
        total_pages = (total + page_size - 1) // page_size if total else 0

        return WordListResponse(
            items=[WordBrief.model_validate(word) for word in words],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    async def search_words(
        self,
        query: str,
        level: LevelEnum | None = None,
        limit: int = 20,
    ) -> list[WordBrief]:
        term = query.strip()
        if not term:
            return []

        safe_limit = max(1, min(limit, 100))
        stmt = select(Word).where(Word.word.ilike(f"%{term}%"))
        if level is not None:
            stmt = stmt.where(Word.level == level.value)

        stmt = stmt.order_by(Word.frequency_rank.is_(None), Word.frequency_rank.asc(), Word.word.asc()).limit(safe_limit)
        words = list((await self.db.scalars(stmt)).all())
        return [WordBrief.model_validate(word) for word in words]

    async def get_word_detail(self, word_id: UUID) -> WordDetail:
        stmt = select(Word).where(Word.id == word_id)
        word = (await self.db.scalars(stmt)).first()
        if word is None:
            raise NotFoundError("Word not found")
        return WordDetail.model_validate(word)

    async def get_level_word_count(self, level: LevelEnum) -> int:
        stmt = select(func.count()).select_from(Word).where(Word.level == level.value)
        return int((await self.db.scalar(stmt)) or 0)

    async def get_cumulative_words(self, level: LevelEnum) -> list[Word]:
        levels = [item.value for item in self._levels_up_to(level)]
        stmt = (
            select(Word)
            .where(Word.level.in_(levels))
            .order_by(Word.frequency_rank.is_(None), Word.frequency_rank.asc(), Word.word.asc())
        )
        return list((await self.db.scalars(stmt)).all())

    async def init_user_words(self, user_id: UUID, level: LevelEnum) -> InitUserWordsResponse:
        await WordBootstrapService(self.db).ensure_word_corpus()
        cumulative_levels = [item.value for item in self._levels_up_to(level)]
        candidate_stmt = select(Word.id).where(Word.level.in_(cumulative_levels))
        candidate_word_ids = [row[0] for row in (await self.db.execute(candidate_stmt)).all()]

        if not candidate_word_ids:
            return InitUserWordsResponse(
                level=level,
                total_candidate_words=0,
                created_user_words=0,
                existing_user_words=0,
            )

        existing_stmt = select(UserWord.word_id).where(
            UserWord.user_id == user_id,
            UserWord.word_id.in_(candidate_word_ids),
        )
        existing_word_ids = set((await self.db.scalars(existing_stmt)).all())

        new_records = [
            UserWord(
                user_id=user_id,
                word_id=word_id,
                status=WordStatus.UNKNOWN.value,
                familiarity=0,
            )
            for word_id in candidate_word_ids
            if word_id not in existing_word_ids
        ]

        if new_records:
            self.db.add_all(new_records)
            await self.db.commit()

        return InitUserWordsResponse(
            level=level,
            total_candidate_words=len(candidate_word_ids),
            created_user_words=len(new_records),
            existing_user_words=len(existing_word_ids),
        )

    async def list_user_words(
        self,
        user_id: UUID,
        status: WordStatus | None = None,
        level: LevelEnum | None = None,
        query: str | None = None,
        sort: str = "familiarity",
        page: int = 1,
        page_size: int = 50,
    ) -> UserWordListResponse:
        page, page_size = self._normalize_pagination(page, page_size)
        filters = [UserWord.user_id == user_id]
        if status is not None:
            filters.append(UserWord.status == status.value)
        if level is not None:
            filters.append(Word.level == level.value)

        query_term = query.strip().casefold() if query is not None and query.strip() else None

        sort_map: dict[str, list[Any]] = {
            "familiarity": [UserWord.familiarity.desc(), UserWord.updated_at.desc()],
            "next_review": [UserWord.next_review_date.asc().nulls_last(), UserWord.familiarity.asc()],
            "frequency": [Word.frequency_rank.asc().nulls_last(), Word.word.asc()],
            "word": [Word.word.asc()],
            "recent": [UserWord.updated_at.desc()],
        }
        sort_columns = sort_map.get(sort, sort_map["familiarity"])

        base_query_stmt = (
            select(UserWord, Word)
            .join(Word, Word.id == UserWord.word_id)
            .where(*filters)
            .order_by(*sort_columns)
        )

        if query_term is None:
            count_stmt = (
                select(func.count())
                .select_from(UserWord)
                .join(Word, Word.id == UserWord.word_id)
                .where(*filters)
            )
            total = int((await self.db.scalar(count_stmt)) or 0)
            query_stmt = base_query_stmt.offset((page - 1) * page_size).limit(page_size)
            rows = (await self.db.execute(query_stmt)).all()
        else:
            all_rows = (await self.db.execute(base_query_stmt)).all()
            filtered_rows = [
                (user_word, word)
                for user_word, word in all_rows
                if query_term in word.word.casefold()
                or query_term in json.dumps(word.meanings or [], ensure_ascii=False).casefold()
            ]
            total = len(filtered_rows)
            start_index = (page - 1) * page_size
            rows = filtered_rows[start_index : start_index + page_size]

        items: list[UserWordBrief] = []
        for user_word, word in rows:
            items.append(
                UserWordBrief(
                    word_id=word.id,
                    word=word.word,
                    pronunciation=word.pronunciation,
                    meanings=word.meanings or [],
                    level=LevelEnum(word.level),
                    status=WordStatus(user_word.status),
                    familiarity=user_word.familiarity,
                    next_review_date=user_word.next_review_date,
                    times_seen=user_word.times_seen,
                    times_correct=user_word.times_correct,
                    times_wrong=user_word.times_wrong,
                )
            )

        total_pages = (total + page_size - 1) // page_size if total else 0
        return UserWordListResponse(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    async def get_user_word_detail(self, user_id: UUID, word_id: UUID) -> UserWordDetailResponse:
        stmt = (
            select(UserWord, Word)
            .join(Word, Word.id == UserWord.word_id)
            .where(UserWord.user_id == user_id, UserWord.word_id == word_id)
        )
        row = (await self.db.execute(stmt)).first()
        if row is None:
            raise NotFoundError("User word record not found")

        user_word, word = row
        return UserWordDetailResponse(
            id=user_word.id,
            user_id=user_word.user_id,
            word_id=user_word.word_id,
            status=WordStatus(user_word.status),
            familiarity=user_word.familiarity,
            ease_factor=user_word.ease_factor,
            interval_days=user_word.interval_days,
            repetitions=user_word.repetitions,
            next_review_date=user_word.next_review_date,
            times_seen=user_word.times_seen,
            times_correct=user_word.times_correct,
            times_wrong=user_word.times_wrong,
            word=WordDetail.model_validate(word),
        )

    async def get_user_word_stats(
        self,
        user_id: UUID,
        level: LevelEnum | None = None,
    ) -> UserWordStatsResponse:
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

        return UserWordStatsResponse(
            total=int(row.total or 0),
            mastered=int(row.mastered or 0),
            reviewing=int(row.reviewing or 0),
            learning=int(row.learning or 0),
            unknown=int(row.unknown or 0),
            due_today=int(row.due_today or 0),
            due_tomorrow=int(row.due_tomorrow or 0),
        )
