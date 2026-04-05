from datetime import date
from uuid import UUID

from pydantic import BaseModel, Field

from app.core.constants import WordStatus


class ReviewSummaryResponse(BaseModel):
    total: int
    learning: int
    reviewing: int
    mastered: int
    due_today: int
    due_tomorrow: int


class FlashcardItem(BaseModel):
    word_id: UUID
    word: str
    pronunciation: str | None = None
    meanings: list[dict] = Field(default_factory=list)
    status: WordStatus
    familiarity: int
    next_review_date: date | None = None


class FlashcardListResponse(BaseModel):
    items: list[FlashcardItem]
    total: int


class FlashcardRateRequest(BaseModel):
    quality: int = Field(..., ge=0, le=5)


class FlashcardRateResponse(BaseModel):
    word_id: UUID
    status: WordStatus
    familiarity: int
    interval_days: int
    next_review_date: date | None
