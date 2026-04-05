from datetime import date

from pydantic import BaseModel


class StatisticsOverviewResponse(BaseModel):
    total_words: int
    mastered_words: int
    reviewing_words: int
    learning_words: int
    due_today: int
    streak_days: int


class HeatmapItem(BaseModel):
    date: date
    value: int


class HeatmapResponse(BaseModel):
    items: list[HeatmapItem]


class WordGrowthItem(BaseModel):
    week: str
    mastered_delta: int


class WordGrowthResponse(BaseModel):
    items: list[WordGrowthItem]


class LevelProgressItem(BaseModel):
    level: str
    total: int
    mastered: int


class LevelProgressResponse(BaseModel):
    items: list[LevelProgressItem]


class MemoryAnalysisResponse(BaseModel):
    total_reviewed: int
    average_accuracy: float
    wrong_count: int
