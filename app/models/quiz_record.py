from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class QuizRecord(Base):
    __tablename__ = "quiz_record"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("user.id"), nullable=False)
    story_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("story.id"), nullable=False)
    word_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("word.id"), nullable=False)
    question_type: Mapped[str] = mapped_column(String(30), nullable=False)
    is_correct: Mapped[bool] = mapped_column(Boolean, nullable=False)
    user_answer: Mapped[str | None] = mapped_column(String(500), nullable=True)
    correct_answer: Mapped[str] = mapped_column(String(500), nullable=False)
    time_spent_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )
