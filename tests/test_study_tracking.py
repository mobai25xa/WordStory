import asyncio
from datetime import date

import pytest
from sqlalchemy import select

from app.models import LearningLog, User, Word
from app.services.llm_service import OpenAICompatibleLLMService


@pytest.fixture
def seeded_words(db_session_factory):
    async def seed():
        words = [
            Word(
                word="apple",
                pronunciation="/a/",
                meanings=[{"pos": "n", "meaning_cn": "苹果", "meaning_en": "apple"}],
                example_sentences=[],
                level="zhongkao",
                frequency_rank=420,
                tags=["seed"],
            ),
            Word(
                word="ability",
                pronunciation="/a/",
                meanings=[{"pos": "n", "meaning_cn": "能力", "meaning_en": "ability"}],
                example_sentences=[],
                level="gaokao",
                frequency_rank=520,
                tags=["seed"],
            ),
            Word(
                word="adapt",
                pronunciation="/a/",
                meanings=[{"pos": "v", "meaning_cn": "适应", "meaning_en": "adapt"}],
                example_sentences=[],
                level="cet4",
                frequency_rank=910,
                tags=["seed"],
            ),
        ]
        async with db_session_factory() as session:
            session.add_all(words)
            await session.commit()

    asyncio.run(seed())


def _register_token(client, email: str) -> str:
    response = client.post(
        "/api/auth/register",
        json={"email": email, "password": "abc12345", "nickname": "Tracker"},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def test_learning_log_updates_for_story_quiz_and_review(client, db_session_factory, seeded_words, monkeypatch):
    async def fake_generate_story(self, user, payload):
        return "Apple and adapt help ability grow."

    monkeypatch.setattr(OpenAICompatibleLLMService, "generate_story", fake_generate_story)

    token = _register_token(client, "tracking-flow@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    story_resp = client.post(
        "/api/stories/generate",
        json={"theme": "campus", "new_word_count": 2, "include_review": False},
        headers=headers,
    )
    assert story_resp.status_code == 200
    story_payload = story_resp.json()

    ratings = [{"word_id": item["word_id"], "quality": 4} for item in story_payload["target_words"]]
    complete_resp = client.post(
        f"/api/stories/{story_payload['id']}/complete",
        json={"ratings": ratings},
        headers=headers,
    )
    assert complete_resp.status_code == 200

    quiz_resp = client.get(f"/api/quiz/{story_payload['id']}", headers=headers)
    assert quiz_resp.status_code == 200
    quiz_payload = quiz_resp.json()

    submit_resp = client.post(
        f"/api/quiz/{story_payload['id']}/submit",
        json={"answers": [{"word_id": item["word_id"], "selected_answer": item["options"][0]} for item in quiz_payload["items"]]},
        headers=headers,
    )
    assert submit_resp.status_code == 200
    quiz_result = submit_resp.json()

    review_resp = client.post(
        f"/api/review/flashcards/{story_payload['target_words'][0]['word_id']}/rate",
        json={"quality": 5},
        headers=headers,
    )
    assert review_resp.status_code == 200

    async def inspect_db() -> dict[str, int | date | None]:
        async with db_session_factory() as session:
            user_row = (await session.execute(select(User.streak_days, User.last_study_date))).one()
            learning_log = (await session.scalars(select(LearningLog))).one()
            return {
                "streak_days": int(user_row.streak_days),
                "last_study_date": user_row.last_study_date,
                "stories_read": int(learning_log.stories_read),
                "new_words_learned": int(learning_log.new_words_learned),
                "words_reviewed": int(learning_log.words_reviewed),
                "quiz_total": int(learning_log.quiz_total),
                "quiz_correct": int(learning_log.quiz_correct),
                "study_duration_minutes": int(learning_log.study_duration_minutes),
            }

    db_state = asyncio.run(inspect_db())

    assert db_state["streak_days"] == 1
    assert db_state["last_study_date"] == date.today()
    assert db_state["stories_read"] == 1
    assert db_state["new_words_learned"] == len(story_payload["target_words"])
    assert db_state["words_reviewed"] == 1
    assert db_state["quiz_total"] == quiz_result["total"]
    assert db_state["quiz_correct"] == quiz_result["correct_count"]
    assert db_state["study_duration_minutes"] > 0


def test_complete_story_is_idempotent_for_learning_log(client, db_session_factory, seeded_words, monkeypatch):
    async def fake_generate_story(self, user, payload):
        return "Apple and adapt help ability grow."

    monkeypatch.setattr(OpenAICompatibleLLMService, "generate_story", fake_generate_story)

    token = _register_token(client, "tracking-idempotent@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    story_resp = client.post(
        "/api/stories/generate",
        json={"theme": "campus", "new_word_count": 2, "include_review": False},
        headers=headers,
    )
    assert story_resp.status_code == 200
    story_payload = story_resp.json()

    ratings = [{"word_id": item["word_id"], "quality": 4} for item in story_payload["target_words"]]
    first_complete_resp = client.post(
        f"/api/stories/{story_payload['id']}/complete",
        json={"ratings": ratings},
        headers=headers,
    )
    assert first_complete_resp.status_code == 200
    assert first_complete_resp.json()["updated_word_count"] == len(story_payload["target_words"])

    second_complete_resp = client.post(
        f"/api/stories/{story_payload['id']}/complete",
        json={"ratings": ratings},
        headers=headers,
    )
    assert second_complete_resp.status_code == 200
    assert second_complete_resp.json()["updated_word_count"] == 0

    async def inspect_db() -> tuple[int, int]:
        async with db_session_factory() as session:
            learning_log = (await session.scalars(select(LearningLog))).one()
            return int(learning_log.stories_read), int(learning_log.new_words_learned)

    stories_read, new_words_learned = asyncio.run(inspect_db())

    assert stories_read == 1
    assert new_words_learned == len(story_payload["target_words"])
