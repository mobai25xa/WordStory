from uuid import UUID

from pydantic import BaseModel, Field


class StorySelectionRequest(BaseModel):
    new_word_count: int = Field(default=6, ge=1, le=30)
    include_review: bool = True
    max_review_words: int | None = Field(default=None, ge=0, le=30)
    exclude_word_ids: list[UUID] = Field(default_factory=list)


class StorySelectionWordItem(BaseModel):
    word_id: UUID
    word: str
    pronunciation: str | None = None
    meanings: list[dict] = Field(default_factory=list)
    is_new: bool
    current_familiarity: int


class StorySelectionResponse(BaseModel):
    target_words: list[StorySelectionWordItem] = Field(default_factory=list)
    new_words: list[StorySelectionWordItem] = Field(default_factory=list)
    review_words: list[StorySelectionWordItem] = Field(default_factory=list)
    due_review_total: int
