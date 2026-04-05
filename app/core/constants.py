from enum import Enum


class LevelEnum(str, Enum):
    ZHONGKAO = "zhongkao"
    GAOKAO = "gaokao"
    CET4 = "cet4"
    CET6 = "cet6"
    KAOYAN = "kaoyan"


class WordStatus(str, Enum):
    UNKNOWN = "unknown"
    LEARNING = "learning"
    REVIEWING = "reviewing"
    MASTERED = "mastered"


class StoryLength(str, Enum):
    SHORT = "short"
    MEDIUM = "medium"
    LONG = "long"


STORY_WORD_COUNT: dict[StoryLength, int] = {
    StoryLength.SHORT: 200,
    StoryLength.MEDIUM: 400,
    StoryLength.LONG: 600,
}

LEVEL_ORDER: list[LevelEnum] = [
    LevelEnum.ZHONGKAO,
    LevelEnum.GAOKAO,
    LevelEnum.CET4,
    LevelEnum.CET6,
    LevelEnum.KAOYAN,
]

LEVEL_WORD_COUNT: dict[LevelEnum, int] = {
    LevelEnum.ZHONGKAO: 1600,
    LevelEnum.GAOKAO: 3500,
    LevelEnum.CET4: 4500,
    LevelEnum.CET6: 6000,
    LevelEnum.KAOYAN: 7000,
}

DEFAULT_EASE_FACTOR = 2.5
MIN_EASE_FACTOR = 1.3
MASTERED_THRESHOLD = 90
MASTERED_INTERVAL = 30
