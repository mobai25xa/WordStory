from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants import LevelEnum
from app.core.exceptions import NotFoundError, WordStoryException
from app.models import Story, StoryWord, User, UserWord, Word
from app.schemas.story import (
    StoryCompleteResponse,
    StoryDetailResponse,
    StoryFavoriteResponse,
    StoryGenerateRequest,
    StoryListResponse,
    StorySummaryResponse,
    StoryWordItem,
)
from app.services.llm_service import OpenAICompatibleLLMService, StoryGenerationPrompt
from app.services.memory_service import MemoryService
from app.services.word_service import WordService
from app.services.word_selector import WordSelector


class StoryService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.word_selector = WordSelector(db)
        self.word_service = WordService(db)
        self.memory_service = MemoryService(db)
        self.llm_service = OpenAICompatibleLLMService()

    @staticmethod
    def _build_title(theme: str, target_words: list[str]) -> str:
        if target_words:
            return f"{theme.title()} Story: {target_words[0].capitalize()} Journey"
        return f"{theme.title()} Story"

    async def create_story(self, user: User, payload: StoryGenerateRequest) -> StoryDetailResponse:
        level = LevelEnum(user.current_level)
        await self.word_service.init_user_words(user_id=user.id, level=level)
        selection = await self.word_selector.select_words_for_story(
            user_id=user.id,
            level=level,
            new_word_count=payload.new_word_count,
            include_review=payload.include_review,
            max_review_words=min(4, payload.new_word_count),
        )
        if not selection.target_words:
            raise WordStoryException(
                message="当前没有可用于生成故事的学习词，请先完成入门设置或检查词库是否已初始化",
                code="STORY_WORDS_NOT_READY",
                status_code=400,
            )

        theme = payload.theme or (user.preferred_themes[0] if user.preferred_themes else "daily life")
        style = user.preferred_style
        target_words = [item.word for item in selection.target_words]
        content = await self.llm_service.generate_story(
            user=user,
            payload=StoryGenerationPrompt(
                theme=theme,
                style=style,
                custom_prompt=payload.custom_prompt,
                story_length=payload.story_length,
                target_words=target_words,
            ),
        )

        story = Story(
            user_id=user.id,
            title=self._build_title(theme=theme, target_words=target_words),
            content=content,
            level=user.current_level,
            theme=theme,
            style=style,
            word_count=len(content.split()),
            new_word_count=len(selection.new_words),
            review_word_count=len(selection.review_words),
            user_prompt=payload.custom_prompt,
        )
        self.db.add(story)
        await self.db.commit()
        await self.db.refresh(story)

        self.db.add_all(
            [
                StoryWord(story_id=story.id, word_id=item.word_id, is_new=item.is_new)
                for item in selection.target_words
            ]
        )
        await self.db.commit()

        return await self.get_story_detail(story.id, user.id)

    async def get_story_detail(self, story_id: UUID, user_id: UUID) -> StoryDetailResponse:
        story_stmt = select(Story).where(Story.id == story_id, Story.user_id == user_id)
        story = (await self.db.scalars(story_stmt)).first()
        if story is None:
            raise NotFoundError("Story not found")

        words_stmt = (
            select(StoryWord, Word, UserWord)
            .join(Word, Word.id == StoryWord.word_id)
            .outerjoin(
                UserWord,
                and_(UserWord.user_id == user_id, UserWord.word_id == StoryWord.word_id),
            )
            .where(StoryWord.story_id == story_id)
            .order_by(StoryWord.created_at.asc())
        )
        rows = (await self.db.execute(words_stmt)).all()

        target_words: list[StoryWordItem] = []
        for story_word, word, user_word in rows:
            target_words.append(
                StoryWordItem(
                    word_id=word.id,
                    word=word.word,
                    pronunciation=word.pronunciation,
                    meanings=word.meanings or [],
                    is_new=story_word.is_new,
                    current_familiarity=user_word.familiarity if user_word is not None else 0,
                )
            )

        return StoryDetailResponse(
            id=story.id,
            title=story.title,
            content=story.content,
            translation=story.translation,
            level=story.level,
            theme=story.theme,
            style=story.style,
            word_count=story.word_count,
            new_word_count=story.new_word_count,
            review_word_count=story.review_word_count,
            is_completed=story.is_completed,
            is_favorited=story.is_favorited,
            created_at=story.created_at,
            target_words=target_words,
        )

    async def list_stories(self, user_id: UUID, page: int = 1, page_size: int = 20) -> StoryListResponse:
        safe_page = max(page, 1)
        safe_size = max(1, min(page_size, 100))
        total_stmt = select(func.count()).select_from(Story).where(Story.user_id == user_id)
        total = int((await self.db.scalar(total_stmt)) or 0)

        stmt = (
            select(Story)
            .where(Story.user_id == user_id)
            .order_by(Story.created_at.desc())
            .offset((safe_page - 1) * safe_size)
            .limit(safe_size)
        )
        stories = list((await self.db.scalars(stmt)).all())
        items = [
            StorySummaryResponse(
                id=story.id,
                title=story.title,
                level=story.level,
                theme=story.theme,
                is_completed=story.is_completed,
                is_favorited=story.is_favorited,
                created_at=story.created_at,
            )
            for story in stories
        ]
        total_pages = (total + safe_size - 1) // safe_size if total else 0
        return StoryListResponse(
            items=items,
            total=total,
            page=safe_page,
            page_size=safe_size,
            total_pages=total_pages,
        )

    async def complete_story(
        self,
        story_id: UUID,
        user_id: UUID,
        ratings: list[dict],
    ) -> StoryCompleteResponse:
        stmt = select(Story).where(Story.id == story_id, Story.user_id == user_id)
        story = (await self.db.scalars(stmt)).first()
        if story is None:
            raise NotFoundError("Story not found")

        story.is_completed = True
        story.completed_at = datetime.now(UTC)
        await self.db.commit()
        await self.db.refresh(story)

        updated = await self.memory_service.batch_update_from_reading(user_id=user_id, word_ratings=ratings)

        return StoryCompleteResponse(
            story_id=story.id,
            is_completed=story.is_completed,
            completed_at=story.completed_at,
            updated_word_count=len(updated),
        )

    async def toggle_favorite(
        self,
        story_id: UUID,
        user_id: UUID,
        is_favorited: bool | None = None,
    ) -> StoryFavoriteResponse:
        stmt = select(Story).where(Story.id == story_id, Story.user_id == user_id)
        story = (await self.db.scalars(stmt)).first()
        if story is None:
            raise NotFoundError("Story not found")

        story.is_favorited = (not story.is_favorited) if is_favorited is None else is_favorited
        await self.db.commit()
        await self.db.refresh(story)

        return StoryFavoriteResponse(story_id=story.id, is_favorited=story.is_favorited)
