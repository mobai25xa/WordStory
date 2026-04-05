from uuid import UUID

from pydantic import BaseModel, Field


class QuizQuestion(BaseModel):
    word_id: UUID
    word: str
    question: str
    options: list[str] = Field(default_factory=list)


class QuizResponse(BaseModel):
    story_id: UUID
    items: list[QuizQuestion]
    total: int


class QuizSubmitAnswer(BaseModel):
    word_id: UUID
    selected_answer: str


class QuizSubmitRequest(BaseModel):
    answers: list[QuizSubmitAnswer]


class QuizResultItem(BaseModel):
    word_id: UUID
    is_correct: bool
    user_answer: str
    correct_answer: str


class QuizSubmitResponse(BaseModel):
    story_id: UUID
    total: int
    correct_count: int
    accuracy: float
    results: list[QuizResultItem]
