from collections import defaultdict
from datetime import date, timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy import case, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants import LEVEL_ORDER, WordStatus
from app.dependencies import get_current_user, get_db
from app.models import LearningLog, QuizRecord, User, UserWord, Word
from app.schemas.statistics import (
    HeatmapItem,
    HeatmapResponse,
    LevelProgressItem,
    LevelProgressResponse,
    MemoryAnalysisResponse,
    StatisticsOverviewResponse,
    WordGrowthItem,
    WordGrowthResponse,
)
from app.services.memory_service import MemoryService

router = APIRouter()


@router.get("/overview", response_model=StatisticsOverviewResponse)
async def get_statistics_overview(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> StatisticsOverviewResponse:
    service = MemoryService(db)
    stats = await service.get_word_stats(user_id=current_user.id)
    return StatisticsOverviewResponse(
        total_words=stats["total"],
        mastered_words=stats["mastered"],
        reviewing_words=stats["reviewing"],
        learning_words=stats["learning"],
        due_today=stats["due_today"],
        streak_days=current_user.streak_days,
    )


@router.get("/heatmap", response_model=HeatmapResponse)
async def get_heatmap(
    months: int = Query(default=3, ge=1, le=12),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> HeatmapResponse:
    start_date = date.today() - timedelta(days=30 * months)
    stmt = (
        select(LearningLog.log_date, LearningLog.study_duration_minutes)
        .where(LearningLog.user_id == current_user.id, LearningLog.log_date >= start_date)
        .order_by(LearningLog.log_date.asc())
    )
    rows = (await db.execute(stmt)).all()
    items = [HeatmapItem(date=row.log_date, value=row.study_duration_minutes) for row in rows]
    return HeatmapResponse(items=items)


@router.get("/word-growth", response_model=WordGrowthResponse)
async def get_word_growth(
    weeks: int = Query(default=8, ge=1, le=52),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> WordGrowthResponse:
    start_date = date.today() - timedelta(days=7 * weeks)
    stmt = (
        select(LearningLog.log_date, LearningLog.new_words_learned)
        .where(LearningLog.user_id == current_user.id, LearningLog.log_date >= start_date)
        .order_by(LearningLog.log_date.asc())
    )
    rows = (await db.execute(stmt)).all()

    weekly: dict[str, int] = defaultdict(int)
    for row in rows:
        iso = row.log_date.isocalendar()
        key = f"{iso.year}-W{iso.week:02d}"
        weekly[key] += int(row.new_words_learned or 0)

    items = [WordGrowthItem(week=week, mastered_delta=value) for week, value in sorted(weekly.items())]
    return WordGrowthResponse(items=items)


@router.get("/level-progress", response_model=LevelProgressResponse)
async def get_level_progress(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> LevelProgressResponse:
    total_stmt = select(Word.level, func.count(Word.id)).group_by(Word.level)
    mastered_stmt = (
        select(Word.level, func.count(UserWord.id))
        .join(UserWord, UserWord.word_id == Word.id)
        .where(UserWord.user_id == current_user.id, UserWord.status == WordStatus.MASTERED.value)
        .group_by(Word.level)
    )

    totals = {row[0]: int(row[1]) for row in (await db.execute(total_stmt)).all()}
    mastered = {row[0]: int(row[1]) for row in (await db.execute(mastered_stmt)).all()}

    items: list[LevelProgressItem] = []
    for level in LEVEL_ORDER:
        key = level.value
        items.append(LevelProgressItem(level=key, total=totals.get(key, 0), mastered=mastered.get(key, 0)))
    return LevelProgressResponse(items=items)


@router.get("/memory-analysis", response_model=MemoryAnalysisResponse)
async def get_memory_analysis(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> MemoryAnalysisResponse:
    stmt = select(
        func.count(QuizRecord.id).label("total"),
        func.sum(case((QuizRecord.is_correct.is_(True), 1), else_=0)).label("correct"),
        func.sum(case((QuizRecord.is_correct.is_(False), 1), else_=0)).label("wrong"),
    ).where(QuizRecord.user_id == current_user.id)
    row = (await db.execute(stmt)).one()

    total = int(row.total or 0)
    correct = int(row.correct or 0)
    wrong = int(row.wrong or 0)
    accuracy = round((correct / total) * 100, 2) if total else 0.0

    return MemoryAnalysisResponse(
        total_reviewed=total,
        average_accuracy=accuracy,
        wrong_count=wrong,
    )
