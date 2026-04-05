import asyncio

import pytest

from app.core.exceptions import WordStoryException
from app.models import User
from app.services.llm_service import OpenAICompatibleLLMService


def test_llm_service_prefers_user_level_configuration():
    service = OpenAICompatibleLLMService()
    service.default_api_base_url = "https://default.example/v1/"
    service.default_api_key = "sk-default-1234"
    service.default_model = "default-model"

    user = User(email="llm-prefers-user@example.com", hashed_password="hashed", nickname="LLM")
    user.llm_api_base_url = "https://user.example/v1/"
    user.llm_api_key = "sk-user-5678"
    user.llm_model = "user-model"

    assert service._resolve_api_base_url(user) == "https://user.example/v1"
    assert service._resolve_api_key(user) == "sk-user-5678"
    assert service._resolve_model(user) == "user-model"


def test_llm_service_falls_back_to_defaults_and_requires_api_key():
    service = OpenAICompatibleLLMService()
    service.default_api_base_url = "https://default.example/v1/"
    service.default_api_key = "sk-default-1234"
    service.default_model = "default-model"

    user = User(email="llm-fallback@example.com", hashed_password="hashed", nickname="LLM")

    assert service._resolve_api_base_url(user) == "https://default.example/v1"
    assert service._resolve_api_key(user) == "sk-default-1234"
    assert service._resolve_model(user) == "default-model"

    service.default_api_key = "your-llm-api-key"
    with pytest.raises(WordStoryException) as exc_info:
        service._resolve_api_key(user)

    assert exc_info.value.code == "LLM_NOT_CONFIGURED"
    assert "LLM API Key" in exc_info.value.message


def test_llm_service_list_models_reads_provider_catalog(monkeypatch):
    service = OpenAICompatibleLLMService()
    captured: dict[str, object] = {}

    class FakeResponse:
        status_code = 200

        @staticmethod
        def json():
            return {
                "data": [
                    {"id": "gpt-4.1"},
                    {"id": "gpt-4.1-mini"},
                    {"id": "gpt-4.1"},
                ]
            }

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            captured["timeout"] = kwargs.get("timeout")

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return None

        async def get(self, url, headers):
            captured["url"] = url
            captured["headers"] = headers
            return FakeResponse()

    monkeypatch.setattr("app.services.llm_service.httpx.AsyncClient", FakeAsyncClient)

    user = User(email="llm-model-catalog@example.com", hashed_password="hashed", nickname="LLM")
    models = asyncio.run(
        service.list_models(
            user,
            api_base_url="https://catalog.example/v1/",
            api_key="sk-catalog-1234",
        )
    )

    assert models == ["gpt-4.1", "gpt-4.1-mini"]
    assert captured["url"] == "https://catalog.example/v1/models"
    assert captured["headers"] == {
        "Authorization": "Bearer sk-catalog-1234",
        "Accept": "application/json",
    }
