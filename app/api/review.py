from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants import LevelEnum, WordStatus
from app.dependencies import get_current_user, get_db
from app.models import User, Word
from app.schemas.review import (
    FlashcardItem,
    FlashcardListResponse,
    FlashcardRateRequest,
    FlashcardRateResponse,
    ReviewSummaryResponse,
)
from app.services.memory_service import MemoryService
from app.services.study_tracking_service import StudyTrackingService

router = APIRouter()


@router.get("/summary", response_model=ReviewSummaryResponse)
async def get_review_summary(
    level: LevelEnum | None = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ReviewSummaryResponse:
    service = MemoryService(db)
    stats = await service.get_word_stats(user_id=current_user.id, level=level)
    return ReviewSummaryResponse(
        total=stats["total"],
        learning=stats["learning"],
        reviewing=stats["reviewing"],
        mastered=stats["mastered"],
        due_today=stats["due_today"],
        due_tomorrow=stats["due_tomorrow"],
    )


@router.get("/flashcards", response_model=FlashcardListResponse)
async def get_flashcards(
    level: LevelEnum | None = None,
    limit: int = Query(default=50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> FlashcardListResponse:
    service = MemoryService(db)
    due_words = await service.get_due_words(user_id=current_user.id, level=level, limit=limit)
    word_ids = [item.word_id for item in due_words]

    if not word_ids:
        return FlashcardListResponse(items=[], total=0)

    words_stmt = select(Word).where(Word.id.in_(word_ids))
    words = list((await db.scalars(words_stmt)).all())
    word_map = {word.id: word for word in words}

    items: list[FlashcardItem] = []
    for user_word in due_words:
        word = word_map.get(user_word.word_id)
        if word is None:
            continue
        items.append(
            FlashcardItem(
                word_id=word.id,
                word=word.word,
                pronunciation=word.pronunciation,
                meanings=word.meanings or [],
                status=WordStatus(user_word.status),
                familiarity=user_word.familiarity,
                next_review_date=user_word.next_review_date,
            )
        )

    return FlashcardListResponse(items=items, total=len(items))


@router.post("/flashcards/{word_id}/rate", response_model=FlashcardRateResponse)
async def rate_flashcard(
    word_id: UUID,
    payload: FlashcardRateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> FlashcardRateResponse:
    service = MemoryService(db)
    user_word = await service.update_word_memory(
        user_id=current_user.id,
        word_id=word_id,
        quality=payload.quality,
    )
    await StudyTrackingService(db).track_review_rating(current_user.id)
    return FlashcardRateResponse(
        word_id=word_id,
        status=WordStatus(user_word.status),
        familiarity=user_word.familiarity,
        interval_days=user_word.interval_days,
        next_review_date=user_word.next_review_date,
    )
