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
            Word(
                word="analyze",
                pronunciation="/a/",
                meanings=[{"pos": "v", "meaning_cn": "分析", "meaning_en": "analyze"}],
                example_sentences=[],
                level="cet4",
                frequency_rank=980,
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
        json={"email": email, "password": "abc12345", "nickname": "StoryUser"},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def _bootstrap_user_words(client, token: str) -> None:
    headers = {"Authorization": f"Bearer {token}"}
    response = client.post("/api/words/init", json={"level": "cet4"}, headers=headers)
    assert response.status_code == 200


def test_story_generate_list_detail(client, seeded_words, monkeypatch):
    async def fake_generate_story(self, user, payload):
        return "A simple English story for quiz tests."

    monkeypatch.setattr(OpenAICompatibleLLMService, "generate_story", fake_generate_story)

    token = _register_token(client, "story-list@example.com")
    _bootstrap_user_words(client, token)
    headers = {"Authorization": f"Bearer {token}"}

    generate_resp = client.post(
        "/api/stories/generate",
        json={"theme": "campus", "new_word_count": 2, "include_review": False},
        headers=headers,
    )
    assert generate_resp.status_code == 200
    story = generate_resp.json()
    assert story["id"]
    assert story["target_words"]
    story_id = story["id"]

    list_resp = client.get("/api/stories", headers=headers)
    assert list_resp.status_code == 200
    list_payload = list_resp.json()
    assert list_payload["total"] == 1
    assert list_payload["items"][0]["id"] == story_id

    detail_resp = client.get(f"/api/stories/{story_id}", headers=headers)
    assert detail_resp.status_code == 200
    detail_payload = detail_resp.json()
    assert detail_payload["id"] == story_id
    assert len(detail_payload["target_words"]) >= 1


def test_story_complete_favorite_and_quiz(client, seeded_words, monkeypatch):
    async def fake_generate_story(self, user, payload):
        return "A simple English story for quiz tests."

    monkeypatch.setattr(OpenAICompatibleLLMService, "generate_story", fake_generate_story)

    token = _register_token(client, "story-quiz@example.com")
    _bootstrap_user_words(client, token)
    headers = {"Authorization": f"Bearer {token}"}

    story_resp = client.post(
        "/api/stories/generate",
        json={"theme": "adventure", "new_word_count": 2, "include_review": True},
        headers=headers,
    )
    assert story_resp.status_code == 200
    story = story_resp.json()
    story_id = story["id"]
    first_word_id = story["target_words"][0]["word_id"]

    complete_resp = client.post(
        f"/api/stories/{story_id}/complete",
        json={"ratings": [{"word_id": first_word_id, "quality": 4}]},
        headers=headers,
    )
    assert complete_resp.status_code == 200
    complete_payload = complete_resp.json()
    assert complete_payload["is_completed"] is True
    assert complete_payload["updated_word_count"] == 1

    fav_resp = client.put(
        f"/api/stories/{story_id}/favorite",
        json={"is_favorited": True},
        headers=headers,
    )
    assert fav_resp.status_code == 200
    assert fav_resp.json()["is_favorited"] is True

    quiz_resp = client.get(f"/api/quiz/{story_id}", headers=headers)
    assert quiz_resp.status_code == 200
    quiz_payload = quiz_resp.json()
    assert quiz_payload["total"] >= 1

    answers = [
        {"word_id": item["word_id"], "selected_answer": item["options"][0]}
        for item in quiz_payload["items"]
    ]
    submit_resp = client.post(
        f"/api/quiz/{story_id}/submit",
        json={"answers": answers},
        headers=headers,
    )
    assert submit_resp.status_code == 200
    submit_payload = submit_resp.json()
    assert submit_payload["total"] == len(answers)
