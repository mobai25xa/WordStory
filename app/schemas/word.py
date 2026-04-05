from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.core.constants import LevelEnum, WordStatus


class WordBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    word: str
    pronunciation: str | None = None
    meanings: list[dict] = Field(default_factory=list)


class WordDetail(WordBrief):
    example_sentences: list[dict] = Field(default_factory=list)
    level: LevelEnum
    frequency_rank: int | None = None
    tags: list[str] = Field(default_factory=list)


class WordListResponse(BaseModel):
    items: list[WordBrief]
    total: int
    page: int
    page_size: int
    total_pages: int


class InitUserWordsRequest(BaseModel):
    level: LevelEnum


class InitUserWordsResponse(BaseModel):
    level: LevelEnum
    total_candidate_words: int
    created_user_words: int
    existing_user_words: int


class UserWordBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    word_id: UUID
    word: str
    pronunciation: str | None = None
    meanings: list[dict] = Field(default_factory=list)
    level: LevelEnum
    status: WordStatus
    familiarity: int
    next_review_date: date | None = None
    times_seen: int
    times_correct: int
    times_wrong: int


class UserWordListResponse(BaseModel):
    items: list[UserWordBrief]
    total: int
    page: int
    page_size: int
    total_pages: int


class UserWordStatsResponse(BaseModel):
    total: int
    mastered: int
    reviewing: int
    learning: int
    unknown: int
    due_today: int
    due_tomorrow: int


class UserWordDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    word_id: UUID
    status: WordStatus
    familiarity: int
    ease_factor: float
    interval_days: int
    repetitions: int
    next_review_date: date | None = None
    times_seen: int
    times_correct: int
    times_wrong: int
    word: WordDetail
