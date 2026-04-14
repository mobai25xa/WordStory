import asyncio

from sqlalchemy import func, select

from app.models import UserWord, Word
from app.services.llm_service import OpenAICompatibleLLMService


def _register_token(client, email: str) -> str:
    response = client.post(
        "/api/auth/register",
        json={"email": email, "password": "abc12345", "nickname": "Story User"},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def test_generate_story_bootstraps_word_corpus_and_user_words(client, db_session_factory, monkeypatch):
    async def fake_generate_story(self, user, payload):
        return "A simple English story that naturally uses the selected vocabulary words."

    async def fake_generate_translation(self, user, story_content):
        return "这是一篇用于测试的中文译文。"

    monkeypatch.setattr(OpenAICompatibleLLMService, "generate_story", fake_generate_story)
    monkeypatch.setattr(OpenAICompatibleLLMService, "generate_translation", fake_generate_translation)

    token = _register_token(client, "story-bootstrap@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    response = client.post(
        "/api/stories/generate",
        json={
            "theme": "旅行",
            "story_length": "short",
            "new_word_count": 3,
            "include_review": True,
        },
        headers=headers,
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["title"]
    assert payload["content"].startswith("A simple English story")
    assert payload["translation"] == "这是一篇用于测试的中文译文。"
    assert len(payload["target_words"]) >= 3

    async def inspect_db() -> tuple[int, int]:
        async with db_session_factory() as session:
            word_count = int((await session.scalar(select(func.count()).select_from(Word))) or 0)
            user_word_count = int((await session.scalar(select(func.count()).select_from(UserWord))) or 0)
            return word_count, user_word_count

    word_count, user_word_count = asyncio.run(inspect_db())
    assert word_count > 0
    assert user_word_count > 0


def test_continue_story_promotes_previous_story_into_series(client, monkeypatch):
    async def fake_generate_story(self, user, payload):
        if payload.series_context:
            return "Chapter two continues naturally from the earlier story."
        return "Chapter one starts the adventure."

    async def fake_generate_translation(self, user, story_content):
        return f"译文：{story_content}"

    monkeypatch.setattr(OpenAICompatibleLLMService, "generate_story", fake_generate_story)
    monkeypatch.setattr(OpenAICompatibleLLMService, "generate_translation", fake_generate_translation)

    token = _register_token(client, "story-series@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    first_response = client.post(
        "/api/stories/generate",
        json={
            "theme": "旅行",
            "story_length": "short",
            "new_word_count": 2,
            "include_review": True,
        },
        headers=headers,
    )
    assert first_response.status_code == 200
    first_story = first_response.json()
    assert first_story["series_id"] is None
    assert first_story["chapter_number"] is None

    second_response = client.post(
        "/api/stories/generate",
        json={
            "story_length": "short",
            "new_word_count": 2,
            "include_review": True,
            "continue_from_story_id": first_story["id"],
        },
        headers=headers,
    )
    assert second_response.status_code == 200
    second_story = second_response.json()
    assert second_story["series_id"]
    assert second_story["chapter_number"] == 2
    assert second_story["translation"] == "译文：Chapter two continues naturally from the earlier story."

    refreshed_first = client.get(f"/api/stories/{first_story['id']}", headers=headers)
    assert refreshed_first.status_code == 200
    refreshed_first_payload = refreshed_first.json()
    assert refreshed_first_payload["series_id"] == second_story["series_id"]
    assert refreshed_first_payload["chapter_number"] == 1


def test_vocabulary_test_bootstraps_word_corpus(client):
    token = _register_token(client, "vocab-bootstrap@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    response = client.get("/api/users/vocabulary-test?count=5", headers=headers)

    assert response.status_code == 200
    payload = response.json()
    assert payload["total"] == 5
    assert len(payload["items"]) == 5
