from __future__ import annotations

from datetime import date, timedelta
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.models import LearningLog, User


class StudyTrackingService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def track_story_completion(
        self,
        user_id: UUID,
        *,
        new_words_learned: int,
        words_reviewed: int,
        story_count: int = 1,
        rated_word_count: int = 0,
    ) -> LearningLog:
        today = date.today()
        user = await self._get_user(user_id)
        learning_log = await self._get_or_create_log(user_id=user_id, log_date=today)

        learning_log.stories_read += max(story_count, 0)
        learning_log.new_words_learned += max(new_words_learned, 0)
        learning_log.words_reviewed += max(words_reviewed, 0)
        learning_log.study_duration_minutes += self._estimate_story_minutes(rated_word_count=rated_word_count)

        self._update_streak(user=user, today=today)
        await self.db.commit()
        return learning_log

    async def track_quiz_submission(
        self,
        user_id: UUID,
        *,
        total_questions: int,
        correct_count: int,
    ) -> LearningLog:
        safe_total = max(total_questions, 0)
        safe_correct = max(min(correct_count, safe_total), 0)
        if safe_total == 0:
            raise ValueError("Quiz submission tracking requires at least one answered question")

        today = date.today()
        user = await self._get_user(user_id)
        learning_log = await self._get_or_create_log(user_id=user_id, log_date=today)

        learning_log.quiz_total += safe_total
        learning_log.quiz_correct += safe_correct
        learning_log.study_duration_minutes += self._estimate_quiz_minutes(total_questions=safe_total)

        self._update_streak(user=user, today=today)
        await self.db.commit()
        return learning_log

    async def track_review_rating(
        self,
        user_id: UUID,
        *,
        reviewed_count: int = 1,
    ) -> LearningLog:
        safe_reviewed = max(reviewed_count, 0)
        if safe_reviewed == 0:
            raise ValueError("Review tracking requires at least one reviewed card")

        today = date.today()
        user = await self._get_user(user_id)
        learning_log = await self._get_or_create_log(user_id=user_id, log_date=today)

        learning_log.words_reviewed += safe_reviewed
        learning_log.study_duration_minutes += safe_reviewed

        self._update_streak(user=user, today=today)
        await self.db.commit()
        return learning_log

    async def _get_user(self, user_id: UUID) -> User:
        user = await self.db.get(User, user_id)
        if user is None:
            raise NotFoundError("User not found")
        return user

    async def _get_or_create_log(self, user_id: UUID, log_date: date) -> LearningLog:
        stmt = select(LearningLog).where(LearningLog.user_id == user_id, LearningLog.log_date == log_date)
        learning_log = (await self.db.scalars(stmt)).first()
        if learning_log is not None:
            return learning_log

        learning_log = LearningLog(
            user_id=user_id,
            log_date=log_date,
            stories_read=0,
            new_words_learned=0,
            words_reviewed=0,
            quiz_correct=0,
            quiz_total=0,
            study_duration_minutes=0,
        )
        self.db.add(learning_log)
        return learning_log

    @staticmethod
    def _update_streak(user: User, today: date) -> None:
        if user.last_study_date == today:
            user.streak_days = max(user.streak_days, 1)
            return

        yesterday = today - timedelta(days=1)
        if user.last_study_date == yesterday:
            user.streak_days = max(user.streak_days, 0) + 1
        else:
            user.streak_days = 1

        user.last_study_date = today

    @staticmethod
    def _estimate_story_minutes(*, rated_word_count: int) -> int:
        # Use a coarse heuristic until the client reports actual reading duration.
        return max(5, rated_word_count * 2)

    @staticmethod
    def _estimate_quiz_minutes(*, total_questions: int) -> int:
        # Keep quiz sessions visible on the heatmap even for short stories.
        return max(2, total_questions)
