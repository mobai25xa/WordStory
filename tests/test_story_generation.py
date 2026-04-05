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

    monkeypatch.setattr(OpenAICompatibleLLMService, "generate_story", fake_generate_story)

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
    assert len(payload["target_words"]) >= 3

    async def inspect_db() -> tuple[int, int]:
        async with db_session_factory() as session:
            word_count = int((await session.scalar(select(func.count()).select_from(Word))) or 0)
            user_word_count = int((await session.scalar(select(func.count()).select_from(UserWord))) or 0)
            return word_count, user_word_count

    word_count, user_word_count = asyncio.run(inspect_db())
    assert word_count > 0
    assert user_word_count > 0


def test_vocabulary_test_bootstraps_word_corpus(client):
    token = _register_token(client, "vocab-bootstrap@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    response = client.get("/api/users/vocabulary-test?count=5", headers=headers)

    assert response.status_code == 200
    payload = response.json()
    assert payload["total"] == 5
    assert len(payload["items"]) == 5
