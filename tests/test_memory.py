from datetime import date, timedelta

import pytest

from app.core.constants import MIN_EASE_FACTOR, WordStatus
from app.core.sm2 import calculate_sm2


def test_first_correct() -> None:
    base_date = date(2026, 1, 1)
    result = calculate_sm2(quality=4, today=base_date)
    assert result.interval_days == 1
    assert result.repetitions == 1
    assert result.next_review_date == base_date + timedelta(days=1)


def test_consecutive_correct() -> None:
    base_date = date(2026, 1, 1)
    r1 = calculate_sm2(quality=5, today=base_date)
    r2 = calculate_sm2(
        quality=5,
        current_ease_factor=r1.ease_factor,
        current_interval=r1.interval_days,
        current_repetitions=r1.repetitions,
        current_familiarity=r1.familiarity,
        today=base_date,
    )
    r3 = calculate_sm2(
        quality=5,
        current_ease_factor=r2.ease_factor,
        current_interval=r2.interval_days,
        current_repetitions=r2.repetitions,
        current_familiarity=r2.familiarity,
        today=base_date,
    )
    assert r1.interval_days == 1
    assert r2.interval_days == 3
    assert r3.interval_days == 7


def test_wrong_resets() -> None:
    result = calculate_sm2(
        quality=1,
        current_ease_factor=2.6,
        current_interval=9,
        current_repetitions=4,
        current_familiarity=60,
    )
    assert result.repetitions == 0
    assert result.interval_days == 1
    assert result.familiarity < 60


def test_ease_factor_decrease() -> None:
    result = calculate_sm2(
        quality=1,
        current_ease_factor=2.5,
        current_interval=3,
        current_repetitions=1,
        current_familiarity=30,
    )
    assert result.ease_factor < 2.5


def test_ease_factor_floor() -> None:
    result = calculate_sm2(
        quality=0,
        current_ease_factor=1.31,
        current_interval=3,
        current_repetitions=1,
        current_familiarity=30,
    )
    assert result.ease_factor >= MIN_EASE_FACTOR


def test_mastered_status() -> None:
    result = calculate_sm2(
        quality=5,
        current_ease_factor=2.7,
        current_interval=35,
        current_repetitions=4,
        current_familiarity=96,
    )
    assert result.status == WordStatus.MASTERED


@pytest.mark.parametrize("quality", [0, 1, 2, 3, 4, 5])
def test_quality_0_to_5(quality: int) -> None:
    result = calculate_sm2(
        quality=quality,
        current_ease_factor=2.5,
        current_interval=3,
        current_repetitions=2,
        current_familiarity=50,
    )
    assert 0 <= result.familiarity <= 100
    assert result.interval_days >= 1


def test_invalid_quality_raises() -> None:
    with pytest.raises(ValueError):
        calculate_sm2(quality=6)
