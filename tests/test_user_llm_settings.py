from app.config import settings
from app.services.llm_service import OpenAICompatibleLLMService


def _register_token(client, email: str) -> str:
    response = client.post(
        "/api/auth/register",
        json={"email": email, "password": "abc12345", "nickname": "LLM User"},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def test_get_llm_settings_returns_defaults(client):
    token = _register_token(client, "llm-defaults@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    response = client.get("/api/users/llm-settings", headers=headers)

    assert response.status_code == 200
    payload = response.json()
    assert payload["api_base_url"] == settings.llm_api_base_url.rstrip("/")
    assert payload["model"] == settings.llm_model
    assert payload["has_api_key"] is False
    assert payload["api_key_masked"] is None


def test_update_llm_settings_persists_base_url_model_and_masked_key(client):
    token = _register_token(client, "llm-update@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    api_key = "sk-test-1234567890"

    response = client.put(
        "/api/users/llm-settings",
        json={
            "api_base_url": "https://example.com/v1/",
            "api_key": api_key,
            "model": "gpt-4.1-mini",
        },
        headers=headers,
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["api_base_url"] == "https://example.com/v1"
    assert payload["model"] == "gpt-4.1-mini"
    assert payload["has_api_key"] is True
    assert payload["api_key_masked"].startswith(api_key[:4])
    assert payload["api_key_masked"].endswith(api_key[-4:])
    assert payload["api_key_masked"] != api_key

    refreshed = client.get("/api/users/llm-settings", headers=headers)
    assert refreshed.status_code == 200
    refreshed_payload = refreshed.json()
    assert refreshed_payload["api_base_url"] == "https://example.com/v1"
    assert refreshed_payload["model"] == "gpt-4.1-mini"
    assert refreshed_payload["has_api_key"] is True


def test_update_llm_settings_keeps_existing_key_when_api_key_omitted(client):
    token = _register_token(client, "llm-keep-key@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    first = client.put(
        "/api/users/llm-settings",
        json={
            "api_base_url": "https://provider-one.example/v1",
            "api_key": "sk-existing-123456",
            "model": "gpt-4o",
        },
        headers=headers,
    )
    assert first.status_code == 200
    first_mask = first.json()["api_key_masked"]

    second = client.put(
        "/api/users/llm-settings",
        json={
            "api_base_url": "https://provider-two.example/v1/",
            "model": "custom-model",
        },
        headers=headers,
    )

    assert second.status_code == 200
    payload = second.json()
    assert payload["api_base_url"] == "https://provider-two.example/v1"
    assert payload["model"] == "custom-model"
    assert payload["has_api_key"] is True
    assert payload["api_key_masked"] == first_mask


def test_list_llm_models_uses_request_base_url_and_optional_key(client, monkeypatch):
    token = _register_token(client, "llm-models@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    captured: dict[str, str | None] = {}

    async def fake_list_models(self, user, api_base_url=None, api_key=None):
        captured["user_email"] = user.email
        captured["api_base_url"] = api_base_url
        captured["api_key"] = api_key
        return ["gpt-4.1-mini", "gpt-4.1"]

    monkeypatch.setattr(OpenAICompatibleLLMService, "list_models", fake_list_models)

    response = client.post(
        "/api/users/llm-settings/models",
        json={
            "api_base_url": "https://provider.example/v1/",
            "api_key": "sk-temporary-1234",
        },
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json() == {
        "api_base_url": "https://provider.example/v1",
        "models": ["gpt-4.1-mini", "gpt-4.1"],
    }
    assert captured == {
        "user_email": "llm-models@example.com",
        "api_base_url": "https://provider.example/v1",
        "api_key": "sk-temporary-1234",
    }
