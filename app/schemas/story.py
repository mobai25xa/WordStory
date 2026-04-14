from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.core.constants import StoryLength


class StoryGenerateRequest(BaseModel):
    theme: str | None = None
    custom_prompt: str | None = None
    story_length: StoryLength = StoryLength.MEDIUM
    new_word_count: int = Field(default=6, ge=1, le=30)
    include_review: bool = True
    include_translation: bool = True
    series_id: UUID | None = None
    continue_from_story_id: UUID | None = None


class StoryWordItem(BaseModel):
    word_id: UUID
    word: str
    pronunciation: str | None = None
    meanings: list[dict] = Field(default_factory=list)
    is_new: bool
    current_familiarity: int


class StorySummaryResponse(BaseModel):
    id: UUID
    title: str
    level: str
    theme: str | None = None
    is_completed: bool
    is_favorited: bool
    created_at: datetime


class StoryDetailResponse(BaseModel):
    id: UUID
    title: str
    content: str
    translation: str | None = None
    series_id: UUID | None = None
    chapter_number: int | None = None
    level: str
    theme: str | None = None
    style: str | None = None
    word_count: int
    new_word_count: int
    review_word_count: int
    is_completed: bool
    is_favorited: bool
    created_at: datetime
    target_words: list[StoryWordItem]


class StoryListResponse(BaseModel):
    items: list[StorySummaryResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class StoryWordRatingItem(BaseModel):
    word_id: UUID
    quality: int = Field(..., ge=0, le=5)


class StoryCompleteRequest(BaseModel):
    ratings: list[StoryWordRatingItem] = Field(default_factory=list)


class StoryCompleteResponse(BaseModel):
    story_id: UUID
    is_completed: bool
    completed_at: datetime | None = None
    updated_word_count: int


class StoryFavoriteRequest(BaseModel):
    is_favorited: bool | None = None


class StoryFavoriteResponse(BaseModel):
    story_id: UUID
    is_favorited: bool
