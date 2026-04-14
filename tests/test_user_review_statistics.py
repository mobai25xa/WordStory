import asyncio

import pytest

from app.models import Word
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
        json={"email": email, "password": "abc12345", "nickname": "StatsUser"},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def test_user_review_statistics_endpoints(client, seeded_words, monkeypatch):
    async def fake_generate_story(self, user, payload):
        return "A simple English story for statistics tests."

    monkeypatch.setattr(OpenAICompatibleLLMService, "generate_story", fake_generate_story)

    token = _register_token(client, "stats-user@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    init_resp = client.post("/api/words/init", json={"level": "cet4"}, headers=headers)
    assert init_resp.status_code == 200

    pref_resp = client.put(
        "/api/users/preferences",
        json={
            "current_level": "cet4",
            "preferred_themes": ["campus", "mystery"],
            "preferred_style": "adventure",
            "preferred_length": "medium",
            "daily_word_goal": 12,
            "words_per_story": 6,
        },
        headers=headers,
    )
    assert pref_resp.status_code == 200

    onboard_resp = client.post("/api/users/onboarding/complete", headers=headers)
    assert onboard_resp.status_code == 200
    assert onboard_resp.json()["is_onboarding_complete"] is True

    test_words_resp = client.get("/api/users/vocabulary-test", headers=headers, params={"count": 5})
    assert test_words_resp.status_code == 200
    words_payload = test_words_resp.json()
    assert words_payload["total"] >= 1

    answers = [{"word_id": item["id"], "answer": "know"} for item in words_payload["items"]]
    submit_test_resp = client.post("/api/users/vocabulary-test", json={"answers": answers}, headers=headers)
    assert submit_test_resp.status_code == 200
    assert submit_test_resp.json()["answered_count"] == len(answers)

    story_resp = client.post(
        "/api/stories/generate",
        json={"theme": "campus", "new_word_count": 2, "include_review": False},
        headers=headers,
    )
    assert story_resp.status_code == 200
    story_id = story_resp.json()["id"]

    quiz_resp = client.get(f"/api/quiz/{story_id}", headers=headers)
    assert quiz_resp.status_code == 200
    quiz_items = quiz_resp.json()["items"]
    submit_quiz_resp = client.post(
        f"/api/quiz/{story_id}/submit",
        json={"answers": [{"word_id": item["word_id"], "selected_answer": item["options"][0]} for item in quiz_items]},
        headers=headers,
    )
    assert submit_quiz_resp.status_code == 200

    review_summary_resp = client.get("/api/review/summary", headers=headers)
    assert review_summary_resp.status_code == 200

    flashcards_resp = client.get("/api/review/flashcards", headers=headers)
    assert flashcards_resp.status_code == 200

    overview_resp = client.get("/api/statistics/overview", headers=headers)
    assert overview_resp.status_code == 200

    heatmap_resp = client.get("/api/statistics/heatmap", headers=headers, params={"months": 3})
    assert heatmap_resp.status_code == 200

    growth_resp = client.get("/api/statistics/word-growth", headers=headers, params={"weeks": 4})
    assert growth_resp.status_code == 200

    level_resp = client.get("/api/statistics/level-progress", headers=headers)
    assert level_resp.status_code == 200
    assert level_resp.json()["items"]

    memory_resp = client.get("/api/statistics/memory-analysis", headers=headers)
    assert memory_resp.status_code == 200
