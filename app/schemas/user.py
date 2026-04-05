from urllib.parse import urlparse
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from app.core.constants import LevelEnum, StoryLength
from app.schemas.word import WordBrief


def _normalize_api_key(value: str | None) -> str | None:
    if value is None:
        return None
    normalized = value.strip()
    if not normalized:
        raise ValueError("API key cannot be empty")
    return normalized


def _normalize_api_base_url(value: str) -> str:
    normalized = value.strip().rstrip("/")
    parsed = urlparse(normalized)
    if not normalized:
        raise ValueError("API base URL cannot be empty")
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise ValueError("API base URL must be a valid http(s) URL")
    return normalized


def _normalize_model(value: str) -> str:
    normalized = value.strip()
    if not normalized:
        raise ValueError("Model cannot be empty")
    return normalized


class UserPreferencesUpdateRequest(BaseModel):
    current_level: LevelEnum | None = None
    preferred_themes: list[str] | None = None
    preferred_style: str | None = Field(default=None, max_length=50)
    preferred_length: StoryLength | None = None
    daily_word_goal: int | None = Field(default=None, ge=1, le=100)
    words_per_story: int | None = Field(default=None, ge=1, le=30)


class UserPreferencesUpdateResponse(BaseModel):
    current_level: LevelEnum
    preferred_themes: list[str]
    preferred_style: str
    preferred_length: StoryLength
    daily_word_goal: int
    words_per_story: int
    is_onboarding_complete: bool


class UserLLMSettingsResponse(BaseModel):
    api_base_url: str
    has_api_key: bool
    api_key_masked: str | None = None
    model: str


class UserLLMSettingsUpdateRequest(BaseModel):
    api_base_url: str = Field(..., min_length=1, max_length=500)
    api_key: str | None = Field(default=None, min_length=1, max_length=500)
    model: str = Field(..., min_length=1, max_length=100)

    @field_validator("api_key")
    @classmethod
    def normalize_api_key(cls, value: str | None) -> str | None:
        return _normalize_api_key(value)

    @field_validator("api_base_url")
    @classmethod
    def normalize_api_base_url(cls, value: str) -> str:
        return _normalize_api_base_url(value)

    @field_validator("model")
    @classmethod
    def normalize_model(cls, value: str) -> str:
        return _normalize_model(value)


class UserLLMModelsRequest(BaseModel):
    api_base_url: str = Field(..., min_length=1, max_length=500)
    api_key: str | None = Field(default=None, min_length=1, max_length=500)

    @field_validator("api_key")
    @classmethod
    def normalize_api_key(cls, value: str | None) -> str | None:
        return _normalize_api_key(value)

    @field_validator("api_base_url")
    @classmethod
    def normalize_api_base_url(cls, value: str) -> str:
        return _normalize_api_base_url(value)


class UserLLMModelsResponse(BaseModel):
    api_base_url: str
    models: list[str]


class VocabularyTestWord(BaseModel):
    id: UUID
    word: str
    pronunciation: str | None = None
    meanings: list[dict] = Field(default_factory=list)


class VocabularyTestResponse(BaseModel):
    items: list[VocabularyTestWord]
    total: int


VocabularyAnswer = Literal["know", "vague", "unknown"]


class VocabularyTestAnswerItem(BaseModel):
    word_id: UUID
    answer: VocabularyAnswer


class VocabularyTestSubmitRequest(BaseModel):
    answers: list[VocabularyTestAnswerItem]


class VocabularyTestSubmitResponse(BaseModel):
    estimated_score: int
    recommended_level: LevelEnum
    answered_count: int
