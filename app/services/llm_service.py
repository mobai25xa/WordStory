from __future__ import annotations

from dataclasses import dataclass

import httpx

from app.config import settings
from app.core.constants import STORY_WORD_COUNT, StoryLength
from app.core.exceptions import LLMServiceError, WordStoryException
from app.models import User


@dataclass(slots=True)
class StoryGenerationPrompt:
    theme: str
    style: str
    custom_prompt: str | None
    story_length: StoryLength
    target_words: list[str]
    series_context: str | None = None


class OpenAICompatibleLLMService:
    def __init__(self) -> None:
        self.default_api_base_url = settings.llm_api_base_url
        self.default_api_key = settings.llm_api_key
        self.default_model = settings.llm_model

    async def generate_story(self, user: User, payload: StoryGenerationPrompt) -> str:
        target_length = STORY_WORD_COUNT[payload.story_length]
        return await self._chat_completion(
            user=user,
            messages=[
                {"role": "system", "content": self._build_system_prompt(target_length=target_length)},
                {"role": "user", "content": self._build_user_prompt(payload=payload, target_length=target_length)},
            ],
            temperature=0.8,
            max_tokens=self._estimate_max_tokens(payload.story_length),
        )

    async def generate_translation(self, user: User, story_content: str) -> str:
        estimated_max_tokens = max(800, min(2400, len(story_content.split()) * 4))
        return await self._chat_completion(
            user=user,
            messages=[
                {"role": "system", "content": self._build_translation_system_prompt()},
                {"role": "user", "content": self._build_translation_user_prompt(story_content)},
            ],
            temperature=0.2,
            max_tokens=estimated_max_tokens,
        )

    async def list_models(
        self,
        user: User,
        api_base_url: str | None = None,
        api_key: str | None = None,
    ) -> list[str]:
        resolved_api_base_url = self._resolve_api_base_url(user, override=api_base_url)
        resolved_api_key = self._resolve_api_key(user, override=api_key)

        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(30.0, connect=10.0)) as client:
                response = await client.get(
                    f"{resolved_api_base_url}/models",
                    headers={
                        "Authorization": f"Bearer {resolved_api_key}",
                        "Accept": "application/json",
                    },
                )
        except httpx.HTTPError as exc:
            raise LLMServiceError("Unable to reach the configured LLM service") from exc

        if response.status_code >= 400:
            provider_message = self._extract_error_message(response)
            raise LLMServiceError(provider_message)

        try:
            payload_json = response.json()
        except ValueError as exc:
            raise LLMServiceError("The LLM service returned invalid JSON") from exc

        model_ids = self._extract_model_ids(payload_json)
        if not model_ids:
            raise LLMServiceError("The LLM service did not return any models")

        return model_ids

    def _resolve_api_base_url(self, user: User, override: str | None = None) -> str:
        base_url = (override if override is not None else user.llm_api_base_url or self.default_api_base_url).strip().rstrip("/")
        if not base_url:
            raise LLMServiceError("The LLM service base URL is not configured")
        return base_url

    def _resolve_api_key(self, user: User, override: str | None = None) -> str:
        api_key = (override if override is not None else user.llm_api_key or self.default_api_key).strip()
        if not api_key or api_key == "your-llm-api-key":
            raise WordStoryException(
                message="请先在设置页配置可用的 LLM API Key",
                code="LLM_NOT_CONFIGURED",
                status_code=400,
            )
        return api_key

    def _resolve_model(self, user: User) -> str:
        model = (user.llm_model or self.default_model).strip()
        if not model:
            raise LLMServiceError("The LLM model is not configured")
        return model

    async def _chat_completion(
        self,
        *,
        user: User,
        messages: list[dict[str, str]],
        temperature: float,
        max_tokens: int,
    ) -> str:
        api_base_url = self._resolve_api_base_url(user)
        api_key = self._resolve_api_key(user)
        model = self._resolve_model(user)
        request_body = {
            "model": model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }

        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=10.0)) as client:
                response = await client.post(
                    f"{api_base_url}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    },
                    json=request_body,
                )
        except httpx.HTTPError as exc:
            raise LLMServiceError("Unable to reach the configured LLM service") from exc

        if response.status_code >= 400:
            provider_message = self._extract_error_message(response)
            raise LLMServiceError(provider_message)

        try:
            payload_json = response.json()
        except ValueError as exc:
            raise LLMServiceError("The LLM service returned invalid JSON") from exc

        content = self._extract_message_content(payload_json)
        if not content:
            raise LLMServiceError("The LLM service returned an empty response")

        return content.strip()

    @staticmethod
    def _build_system_prompt(target_length: int) -> str:
        return (
            "You are an English-learning story writer for Chinese learners. "
            "Write only the story body in natural English, with no markdown, no title, and no explanations. "
            f"Keep the story coherent, readable, and close to {target_length} English words."
        )

    @staticmethod
    def _build_user_prompt(payload: StoryGenerationPrompt, target_length: int) -> str:
        target_words = ", ".join(payload.target_words)
        custom_prompt = payload.custom_prompt.strip() if payload.custom_prompt else "None"
        prompt = (
            f"Theme: {payload.theme}\n"
            f"Style: {payload.style}\n"
            f"Story length target: about {target_length} English words\n"
            f"Target words that must all appear naturally: {target_words}\n"
            f"Additional user prompt: {custom_prompt}\n"
            "Requirements:\n"
            "- Use every target word naturally in context.\n"
            "- Keep the language clear enough for English learners.\n"
            "- Make the plot complete and easy to follow.\n"
            "- Do not output bullet points or section headers.\n"
            "- Output English only."
        )
        if payload.series_context:
            prompt += (
                "\n"
                "Continuation context from the previous chapter:\n"
                f"{payload.series_context.strip()}\n"
                "Additional continuation requirement:\n"
                "- Continue naturally from the context above while still making this chapter readable on its own."
            )
        return prompt

    @staticmethod
    def _build_translation_system_prompt() -> str:
        return (
            "You are a precise translator for Chinese English learners. "
            "Translate the full English story into fluent Simplified Chinese. "
            "Preserve paragraph breaks and narrative meaning. "
            "Output only the Chinese translation."
        )

    @staticmethod
    def _build_translation_user_prompt(story_content: str) -> str:
        return f"Translate the following English story into Simplified Chinese:\n\n{story_content}"

    @staticmethod
    def _estimate_max_tokens(story_length: StoryLength) -> int:
        if story_length == StoryLength.SHORT:
            return 600
        if story_length == StoryLength.LONG:
            return 1600
        return 1000

    @staticmethod
    def _extract_error_message(response: httpx.Response) -> str:
        try:
            payload = response.json()
        except ValueError:
            return f"LLM service request failed with status {response.status_code}"

        error = payload.get("error")
        if isinstance(error, dict):
            message = error.get("message")
            if isinstance(message, str) and message.strip():
                return f"{message.strip()} (status {response.status_code})"
        return f"LLM service request failed with status {response.status_code}"

    @staticmethod
    def _extract_message_content(payload: dict) -> str:
        choices = payload.get("choices")
        if not isinstance(choices, list) or not choices:
            return ""

        message = choices[0].get("message")
        if not isinstance(message, dict):
            return ""

        content = message.get("content")
        if isinstance(content, str):
            return content
        if isinstance(content, list):
            text_parts: list[str] = []
            for item in content:
                if isinstance(item, dict):
                    text = item.get("text")
                    if isinstance(text, str) and text:
                        text_parts.append(text)
            return "\n".join(text_parts)
        return ""

    @staticmethod
    def _extract_model_ids(payload: dict | list) -> list[str]:
        if isinstance(payload, dict):
            raw_items = payload.get("data")
        elif isinstance(payload, list):
            raw_items = payload
        else:
            raw_items = None

        if not isinstance(raw_items, list):
            return []

        model_ids: list[str] = []
        seen: set[str] = set()
        for item in raw_items:
            if isinstance(item, str):
                candidate = item
            elif isinstance(item, dict):
                candidate = item.get("id") or item.get("name")
            else:
                candidate = None

            if not isinstance(candidate, str):
                continue

            normalized = candidate.strip()
            if not normalized or normalized in seen:
                continue

            seen.add(normalized)
            model_ids.append(normalized)

        return model_ids
