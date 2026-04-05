from __future__ import annotations

import uuid
from datetime import date, datetime

from sqlalchemy import Boolean, Date, DateTime, Integer, JSON, String, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class User(Base):
    __tablename__ = "user"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    nickname: Mapped[str] = mapped_column(String(100), nullable=False)
    avatar_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    current_level: Mapped[str] = mapped_column(String(20), nullable=False, default="cet4")
    preferred_themes: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    preferred_style: Mapped[str] = mapped_column(String(50), nullable=False, default="冒险刺激")
    preferred_length: Mapped[str] = mapped_column(String(20), nullable=False, default="medium")
    daily_word_goal: Mapped[int] = mapped_column(Integer, nullable=False, default=10)
    words_per_story: Mapped[int] = mapped_column(Integer, nullable=False, default=6)
    llm_api_base_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    llm_api_key: Mapped[str | None] = mapped_column(String(500), nullable=True)
    llm_model: Mapped[str | None] = mapped_column(String(100), nullable=True)
    is_onboarding_complete: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    streak_days: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    last_study_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    user_words: Mapped[list["UserWord"]] = relationship("UserWord", back_populates="user")
    stories: Mapped[list["Story"]] = relationship("Story", back_populates="user")
