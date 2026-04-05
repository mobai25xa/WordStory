import asyncio

import pytest

from app.models import Word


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
            Word(
                word="coherent",
                pronunciation="/a/",
                meanings=[{"pos": "adj", "meaning_cn": "连贯", "meaning_en": "coherent"}],
                example_sentences=[],
                level="cet6",
                frequency_rank=1890,
                tags=["seed"],
            ),
        ]

        async with db_session_factory() as session:
            session.add_all(words)
            await session.commit()
            return {word.word: str(word.id) for word in words}

    return asyncio.run(seed())


def register_and_get_token(client, email: str = "word-user@example.com") -> str:
    response = client.post(
        "/api/auth/register",
        json={"email": email, "password": "abc12345", "nickname": "WordUser"},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def test_get_words_by_level(client, seeded_words):
    response = client.get("/api/words", params={"level": "cet4", "page": 1, "page_size": 10})
    assert response.status_code == 200
    payload = response.json()
    assert payload["total"] == 2
    assert payload["items"][0]["word"] == "adapt"
    assert payload["items"][1]["word"] == "analyze"


def test_search_words(client, seeded_words):
    response = client.get("/api/words/search", params={"q": "ana", "level": "cet4"})
    assert response.status_code == 200
    payload = response.json()
    assert len(payload) == 1
    assert payload[0]["word"] == "analyze"


def test_get_word_detail(client, seeded_words):
    word_id = seeded_words["analyze"]
    response = client.get(f"/api/words/{word_id}")
    assert response.status_code == 200
    payload = response.json()
    assert payload["word"] == "analyze"
    assert payload["level"] == "cet4"


def test_init_user_words_requires_auth(client, seeded_words):
    response = client.post("/api/words/init", json={"level": "cet4"})
    assert response.status_code == 401


def test_init_user_words_success_and_idempotent(client, seeded_words):
    token = register_and_get_token(client, email="init-user@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    first = client.post("/api/words/init", json={"level": "cet4"}, headers=headers)
    assert first.status_code == 200
    first_payload = first.json()
    assert first_payload["total_candidate_words"] == 4
    assert first_payload["created_user_words"] == 4
    assert first_payload["existing_user_words"] == 0

    second = client.post("/api/words/init", json={"level": "cet4"}, headers=headers)
    assert second.status_code == 200
    second_payload = second.json()
    assert second_payload["total_candidate_words"] == 4
    assert second_payload["created_user_words"] == 0
    assert second_payload["existing_user_words"] == 4


def test_my_words_and_stats(client, seeded_words):
    token = register_and_get_token(client, email="mywords-user@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    init_resp = client.post("/api/words/init", json={"level": "cet4"}, headers=headers)
    assert init_resp.status_code == 200

    list_resp = client.get("/api/words/my", headers=headers, params={"page": 1, "page_size": 20})
    assert list_resp.status_code == 200
    list_payload = list_resp.json()
    assert list_payload["total"] == 4
    assert len(list_payload["items"]) == 4

    stats_resp = client.get("/api/words/my/stats", headers=headers)
    assert stats_resp.status_code == 200
    stats_payload = stats_resp.json()
    assert stats_payload["total"] == 4
    assert stats_payload["unknown"] == 4

    first_word_id = list_payload["items"][0]["word_id"]
    detail_resp = client.get(f"/api/words/my/{first_word_id}", headers=headers)
    assert detail_resp.status_code == 200
    detail_payload = detail_resp.json()
    assert detail_payload["word"]["word"] in {"apple", "ability", "adapt", "analyze"}


def test_my_words_supports_query_filter(client, seeded_words):
    token = register_and_get_token(client, email="mywords-search@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    init_resp = client.post("/api/words/init", json={"level": "cet4"}, headers=headers)
    assert init_resp.status_code == 200

    english_query = client.get(
        "/api/words/my",
        headers=headers,
        params={"q": "adapt", "page": 1, "page_size": 20},
    )
    assert english_query.status_code == 200
    english_payload = english_query.json()
    assert english_payload["total"] == 1
    assert english_payload["items"][0]["word"] == "adapt"

    chinese_query = client.get(
        "/api/words/my",
        headers=headers,
        params={"q": "分析", "page": 1, "page_size": 20},
    )
    assert chinese_query.status_code == 200
    chinese_payload = chinese_query.json()
    assert chinese_payload["total"] == 1
    assert chinese_payload["items"][0]["word"] == "analyze"
