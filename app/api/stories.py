from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_current_user, get_db
from app.models import User
from app.schemas.story import (
    StoryCompleteRequest,
    StoryCompleteResponse,
    StoryDetailResponse,
    StoryFavoriteRequest,
    StoryFavoriteResponse,
    StoryGenerateRequest,
    StoryListResponse,
)
from app.services.story_service import StoryService

router = APIRouter()


@router.post("/generate", response_model=StoryDetailResponse)
async def generate_story(
    payload: StoryGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> StoryDetailResponse:
    service = StoryService(db)
    return await service.create_story(user=current_user, payload=payload)


@router.get("/", response_model=StoryListResponse)
async def get_story_list(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> StoryListResponse:
    service = StoryService(db)
    return await service.list_stories(user_id=current_user.id, page=page, page_size=page_size)


@router.get("/{story_id}", response_model=StoryDetailResponse)
async def get_story_detail(
    story_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> StoryDetailResponse:
    service = StoryService(db)
    return await service.get_story_detail(story_id=story_id, user_id=current_user.id)


@router.post("/{story_id}/complete", response_model=StoryCompleteResponse)
async def complete_story(
    story_id: UUID,
    payload: StoryCompleteRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> StoryCompleteResponse:
    service = StoryService(db)
    ratings = [{"word_id": item.word_id, "quality": item.quality} for item in payload.ratings]
    return await service.complete_story(story_id=story_id, user_id=current_user.id, ratings=ratings)


@router.put("/{story_id}/favorite", response_model=StoryFavoriteResponse)
async def toggle_story_favorite(
    story_id: UUID,
    payload: StoryFavoriteRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> StoryFavoriteResponse:
    service = StoryService(db)
    return await service.toggle_favorite(
        story_id=story_id,
        user_id=current_user.id,
        is_favorited=payload.is_favorited,
    )
