from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants import LevelEnum, WordStatus
from app.dependencies import get_current_user, get_db
from app.models import User
from app.schemas.word import (
    InitUserWordsRequest,
    InitUserWordsResponse,
    UserWordDetailResponse,
    UserWordListResponse,
    UserWordStatsResponse,
    WordBrief,
    WordDetail,
    WordListResponse,
)
from app.services.word_service import WordService

router = APIRouter()


@router.get("/", response_model=WordListResponse)
async def get_words(
    level: LevelEnum,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
) -> WordListResponse:
    service = WordService(db)
    return await service.get_words_by_level(level=level, page=page, page_size=page_size)


@router.get("/search", response_model=list[WordBrief])
async def search_words(
    q: str = Query(..., min_length=1),
    level: LevelEnum | None = None,
    limit: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
) -> list[WordBrief]:
    service = WordService(db)
    return await service.search_words(query=q, level=level, limit=limit)


@router.post("/init", response_model=InitUserWordsResponse)
async def init_user_words(
    payload: InitUserWordsRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> InitUserWordsResponse:
    service = WordService(db)
    return await service.init_user_words(user_id=current_user.id, level=payload.level)


@router.get("/my", response_model=UserWordListResponse)
async def list_my_words(
    status: WordStatus | None = None,
    level: LevelEnum | None = None,
    q: str | None = Query(default=None),
    sort: str = Query(default="familiarity"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserWordListResponse:
    service = WordService(db)
    return await service.list_user_words(
        user_id=current_user.id,
        status=status,
        level=level,
        query=q,
        sort=sort,
        page=page,
        page_size=page_size,
    )


@router.get("/my/stats", response_model=UserWordStatsResponse)
async def get_my_word_stats(
    level: LevelEnum | None = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserWordStatsResponse:
    service = WordService(db)
    return await service.get_user_word_stats(user_id=current_user.id, level=level)


@router.get("/my/{word_id}", response_model=UserWordDetailResponse)
async def get_my_word_detail(
    word_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserWordDetailResponse:
    service = WordService(db)
    return await service.get_user_word_detail(user_id=current_user.id, word_id=word_id)


@router.get("/{word_id}", response_model=WordDetail)
async def get_word_detail(word_id: UUID, db: AsyncSession = Depends(get_db)) -> WordDetail:
    service = WordService(db)
    return await service.get_word_detail(word_id=word_id)
