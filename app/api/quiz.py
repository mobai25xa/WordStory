from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_current_user, get_db
from app.models import User
from app.schemas.quiz import QuizResponse, QuizSubmitRequest, QuizSubmitResponse
from app.services.quiz_service import QuizService

router = APIRouter()


@router.get("/{story_id}", response_model=QuizResponse)
async def get_quiz(
    story_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> QuizResponse:
    service = QuizService(db)
    return await service.get_quiz(story_id=story_id, user_id=current_user.id)


@router.post("/{story_id}/submit", response_model=QuizSubmitResponse)
async def submit_quiz(
    story_id: UUID,
    payload: QuizSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> QuizSubmitResponse:
    service = QuizService(db)
    return await service.submit_quiz(story_id=story_id, user_id=current_user.id, payload=payload)
