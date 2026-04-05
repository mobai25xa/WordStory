from __future__ import annotations

from dataclasses import dataclass
from datetime import date, timedelta

from app.core.constants import DEFAULT_EASE_FACTOR, MASTERED_INTERVAL, MASTERED_THRESHOLD, MIN_EASE_FACTOR, WordStatus


@dataclass(slots=True)
class SM2Result:
    ease_factor: float
    interval_days: int
    repetitions: int
    familiarity: int
    next_review_date: date
    status: WordStatus


def _resolve_status(familiarity: int, interval_days: int) -> WordStatus:
    if familiarity >= MASTERED_THRESHOLD and interval_days >= MASTERED_INTERVAL:
        return WordStatus.MASTERED
    if familiarity >= 40:
        return WordStatus.REVIEWING
    if familiarity > 0:
        return WordStatus.LEARNING
    return WordStatus.UNKNOWN


def calculate_sm2(
    quality: int,
    current_ease_factor: float = DEFAULT_EASE_FACTOR,
    current_interval: int = 0,
    current_repetitions: int = 0,
    current_familiarity: int = 0,
    today: date | None = None,
) -> SM2Result:
    if quality < 0 or quality > 5:
        raise ValueError("quality must be between 0 and 5")

    base_date = today or date.today()
    current_ef = max(MIN_EASE_FACTOR, float(current_ease_factor))

    delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)
    new_ef = max(MIN_EASE_FACTOR, current_ef + delta)

    familiarity = max(0, min(100, int(current_familiarity)))
    repetitions = max(0, int(current_repetitions))

    if quality >= 3:
        if repetitions == 0:
            interval_days = 1
        elif repetitions == 1:
            interval_days = 3
        elif repetitions == 2:
            interval_days = 7
        else:
            interval_days = max(1, int(round(max(1, current_interval) * new_ef)))

        repetitions += 1
        familiarity_gain = {3: 8, 4: 12, 5: 16}[quality]
        familiarity = min(100, familiarity + familiarity_gain)
    else:
        repetitions = 0
        interval_days = 1
        familiarity_loss = {2: 8, 1: 15, 0: 25}[quality]
        familiarity = max(0, familiarity - familiarity_loss)

    status = _resolve_status(familiarity=familiarity, interval_days=interval_days)
    next_review_date = base_date + timedelta(days=interval_days)

    return SM2Result(
        ease_factor=round(new_ef, 4),
        interval_days=interval_days,
        repetitions=repetitions,
        familiarity=familiarity,
        next_review_date=next_review_date,
        status=status,
    )
