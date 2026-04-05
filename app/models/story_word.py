from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class StoryWord(Base):
    __tablename__ = "story_word"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    story_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("story.id"), nullable=False)
    word_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("word.id"), nullable=False)
    is_new: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    user_rating: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    story: Mapped["Story"] = relationship("Story", back_populates="story_words")
    word: Mapped["Word"] = relationship("Word")
