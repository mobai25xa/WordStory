from __future__ import annotations

import random
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.models import QuizRecord, Story, StoryWord, Word
from app.schemas.quiz import (
    QuizQuestion,
    QuizResponse,
    QuizResultItem,
    QuizSubmitRequest,
    QuizSubmitResponse,
)
from app.services.study_tracking_service import StudyTrackingService


def _extract_meaning(word: Word) -> str:
    if isinstance(word.meanings, list) and word.meanings:
        first = word.meanings[0]
        if isinstance(first, dict):
            meaning_cn = first.get("meaning_cn")
            meaning_en = first.get("meaning_en")
            if isinstance(meaning_cn, str) and meaning_cn.strip():
                return meaning_cn.strip()
            if isinstance(meaning_en, str) and meaning_en.strip():
                return meaning_en.strip()
    return word.word


class QuizService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.study_tracking_service = StudyTrackingService(db)

    async def _get_story_words(self, story_id: UUID, user_id: UUID) -> list[Word]:
        story_stmt = select(Story).where(Story.id == story_id, Story.user_id == user_id)
        story = (await self.db.scalars(story_stmt)).first()
        if story is None:
            raise NotFoundError("Story not found")

        words_stmt = (
            select(Word)
            .join(StoryWord, StoryWord.word_id == Word.id)
            .where(StoryWord.story_id == story_id)
            .order_by(StoryWord.created_at.asc())
        )
        return list((await self.db.scalars(words_stmt)).all())

    async def get_quiz(self, story_id: UUID, user_id: UUID) -> QuizResponse:
        story_words = await self._get_story_words(story_id=story_id, user_id=user_id)
        meanings_pool = [_extract_meaning(item) for item in story_words]

        rnd = random.Random(str(story_id))
        items: list[QuizQuestion] = []
        for word in story_words:
            correct = _extract_meaning(word)
            distractor_candidates = [item for item in meanings_pool if item != correct]
            distractors = rnd.sample(distractor_candidates, k=min(3, len(distractor_candidates)))
            options = [correct, *distractors]
            rnd.shuffle(options)

            items.append(
                QuizQuestion(
                    word_id=word.id,
                    word=word.word,
                    question=f"What is the best meaning of '{word.word}'?",
                    options=options,
                )
            )

        return QuizResponse(story_id=story_id, items=items, total=len(items))

    async def submit_quiz(
        self,
        story_id: UUID,
        user_id: UUID,
        payload: QuizSubmitRequest,
    ) -> QuizSubmitResponse:
        story_words = await self._get_story_words(story_id=story_id, user_id=user_id)
        correct_map = {word.id: _extract_meaning(word) for word in story_words}

        records: list[QuizRecord] = []
        results: list[QuizResultItem] = []
        for answer in payload.answers:
            correct_answer = correct_map.get(answer.word_id)
            if correct_answer is None:
                continue

            is_correct = answer.selected_answer == correct_answer
            records.append(
                QuizRecord(
                    user_id=user_id,
                    story_id=story_id,
                    word_id=answer.word_id,
                    question_type="meaning_choice",
                    is_correct=is_correct,
                    user_answer=answer.selected_answer,
                    correct_answer=correct_answer,
                )
            )
            results.append(
                QuizResultItem(
                    word_id=answer.word_id,
                    is_correct=is_correct,
                    user_answer=answer.selected_answer,
                    correct_answer=correct_answer,
                )
            )

        if records:
            self.db.add_all(records)
            await self.db.commit()

        total = len(results)
        correct_count = sum(1 for item in results if item.is_correct)
        accuracy = round((correct_count / total) * 100, 2) if total else 0.0

        if total > 0:
            await self.study_tracking_service.track_quiz_submission(
                user_id=user_id,
                total_questions=total,
                correct_count=correct_count,
            )

        return QuizSubmitResponse(
            story_id=story_id,
            total=total,
            correct_count=correct_count,
            accuracy=accuracy,
            results=results,
        )
