from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.constants import LEVEL_ORDER, LEVEL_WORD_COUNT, LevelEnum, StoryLength
from app.dependencies import get_current_user, get_db
from app.models import User, Word
from app.schemas.auth import UserMeResponse
from app.schemas.user import (
    UserLLMModelsRequest,
    UserLLMModelsResponse,
    UserLLMSettingsResponse,
    UserLLMSettingsUpdateRequest,
    UserPreferencesUpdateRequest,
    UserPreferencesUpdateResponse,
    VocabularyTestResponse,
    VocabularyTestSubmitRequest,
    VocabularyTestSubmitResponse,
    VocabularyTestWord,
)
from app.services.llm_service import OpenAICompatibleLLMService
from app.services.word_bootstrap_service import WordBootstrapService
from app.services.word_service import WordService


router = APIRouter()


def _mask_api_key(value: str | None) -> str | None:
    if not value:
        return None
    if len(value) <= 8:
        return "*" * len(value)
    return f"{value[:4]}{'*' * (len(value) - 8)}{value[-4:]}"


def _resolve_api_base_url(user: User) -> str:
    return (user.llm_api_base_url or settings.llm_api_base_url).strip().rstrip("/")


def _resolve_model(user: User) -> str:
    return (user.llm_model or settings.llm_model).strip()


def _levels_up_to(level: LevelEnum) -> list[LevelEnum]:
    idx = LEVEL_ORDER.index(level)
    return LEVEL_ORDER[: idx + 1]


def _recommended_level_from_score(score: int) -> LevelEnum:
    matched = LevelEnum.ZHONGKAO
    for level in LEVEL_ORDER:
        if score >= LEVEL_WORD_COUNT[level]:
            matched = level
    return matched


@router.get("/me", response_model=UserMeResponse)
async def get_me(current_user: User = Depends(get_current_user)) -> UserMeResponse:
    return UserMeResponse.model_validate(current_user)


@router.get("/llm-settings", response_model=UserLLMSettingsResponse)
async def get_llm_settings(current_user: User = Depends(get_current_user)) -> UserLLMSettingsResponse:
    return UserLLMSettingsResponse(
        api_base_url=_resolve_api_base_url(current_user),
        has_api_key=bool(current_user.llm_api_key),
        api_key_masked=_mask_api_key(current_user.llm_api_key),
        model=_resolve_model(current_user),
    )


@router.post("/llm-settings/models", response_model=UserLLMModelsResponse)
async def list_llm_models(
    payload: UserLLMModelsRequest,
    current_user: User = Depends(get_current_user),
) -> UserLLMModelsResponse:
    service = OpenAICompatibleLLMService()
    model_ids = await service.list_models(
        current_user,
        api_base_url=payload.api_base_url,
        api_key=payload.api_key,
    )
    return UserLLMModelsResponse(api_base_url=payload.api_base_url, models=model_ids)


@router.put("/llm-settings", response_model=UserLLMSettingsResponse)
async def update_llm_settings(
    payload: UserLLMSettingsUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserLLMSettingsResponse:
    current_user.llm_api_base_url = payload.api_base_url
    current_user.llm_model = payload.model
    if payload.api_key is not None:
        current_user.llm_api_key = payload.api_key

    await db.commit()
    await db.refresh(current_user)

    return UserLLMSettingsResponse(
        api_base_url=_resolve_api_base_url(current_user),
        has_api_key=bool(current_user.llm_api_key),
        api_key_masked=_mask_api_key(current_user.llm_api_key),
        model=_resolve_model(current_user),
    )


@router.put("/preferences", response_model=UserPreferencesUpdateResponse)
async def update_preferences(
    payload: UserPreferencesUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserPreferencesUpdateResponse:
    if payload.current_level is not None:
        current_user.current_level = payload.current_level.value
    if payload.preferred_themes is not None:
        current_user.preferred_themes = payload.preferred_themes
    if payload.preferred_style is not None:
        current_user.preferred_style = payload.preferred_style
    if payload.preferred_length is not None:
        current_user.preferred_length = payload.preferred_length.value
    if payload.daily_word_goal is not None:
        current_user.daily_word_goal = payload.daily_word_goal
    if payload.words_per_story is not None:
        current_user.words_per_story = payload.words_per_story

    await db.commit()
    await db.refresh(current_user)

    return UserPreferencesUpdateResponse(
        current_level=LevelEnum(current_user.current_level),
        preferred_themes=current_user.preferred_themes or [],
        preferred_style=current_user.preferred_style,
        preferred_length=StoryLength(current_user.preferred_length),
        daily_word_goal=current_user.daily_word_goal,
        words_per_story=current_user.words_per_story,
        is_onboarding_complete=current_user.is_onboarding_complete,
    )


@router.post("/onboarding/complete", response_model=UserMeResponse)
async def complete_onboarding(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserMeResponse:
    await WordService(db).init_user_words(user_id=current_user.id, level=LevelEnum(current_user.current_level))
    current_user.is_onboarding_complete = True
    await db.commit()
    await db.refresh(current_user)
    return UserMeResponse.model_validate(current_user)


@router.get("/vocabulary-test", response_model=VocabularyTestResponse)
async def get_vocabulary_test_words(
    count: int = Query(default=30, ge=5, le=50),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> VocabularyTestResponse:
    await WordBootstrapService(db).ensure_word_corpus()
    current_level = LevelEnum(current_user.current_level)
    cumulative_levels = [item.value for item in _levels_up_to(current_level)]

    stmt = (
        select(Word)
        .where(Word.level.in_(cumulative_levels))
        .order_by(Word.frequency_rank.is_(None), Word.frequency_rank.asc(), Word.word.asc())
        .limit(count)
    )
    words = list((await db.scalars(stmt)).all())

    return VocabularyTestResponse(
        items=[VocabularyTestWord(id=word.id, word=word.word, pronunciation=word.pronunciation, meanings=word.meanings) for word in words],
        total=len(words),
    )


@router.post("/vocabulary-test", response_model=VocabularyTestSubmitResponse)
async def submit_vocabulary_test(
    payload: VocabularyTestSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> VocabularyTestSubmitResponse:
    score_weight = {"know": 1.0, "vague": 0.4, "unknown": 0.0}
    if not payload.answers:
        estimated_score = 0
    else:
        average = sum(score_weight[item.answer] for item in payload.answers) / len(payload.answers)
        estimated_score = int(round(average * LEVEL_WORD_COUNT[LevelEnum.KAOYAN]))

    recommended_level = _recommended_level_from_score(estimated_score)
    current_user.current_level = recommended_level.value
    await db.commit()

    return VocabularyTestSubmitResponse(
        estimated_score=estimated_score,
        recommended_level=recommended_level,
        answered_count=len(payload.answers),
    )
