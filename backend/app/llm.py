from abc import ABC, abstractmethod

from fastapi import HTTPException


class LLMProvider(ABC):
    @abstractmethod
    async def complete(self, system_prompt: str, user_prompt: str) -> str:
        ...

    @property
    @abstractmethod
    def model_name(self) -> str:
        ...


class OpenAIProvider(LLMProvider):
    def __init__(self, api_key: str, model: str) -> None:
        from openai import AsyncOpenAI
        self._client = AsyncOpenAI(api_key=api_key)
        self._model = model

    @property
    def model_name(self) -> str:
        return self._model

    async def complete(self, system_prompt: str, user_prompt: str) -> str:
        response = await self._client.chat.completions.create(
            model=self._model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            max_tokens=200,
            temperature=0.7,
        )
        return response.choices[0].message.content or ""


class FakeProvider(LLMProvider):
    """Deterministic provider for tests — never calls any real API."""

    @property
    def model_name(self) -> str:
        return "fake"

    async def complete(self, system_prompt: str, user_prompt: str) -> str:
        return "Thank you for your feedback. We appreciate your time."


def get_provider() -> LLMProvider:
    from app.settings import settings

    if not settings.openai_api_key:
        raise HTTPException(
            status_code=503,
            detail="AI reply drafts are not available: OPENAI_API_KEY is not configured.",
        )
    return OpenAIProvider(
        api_key=settings.openai_api_key,
        model=settings.openai_model,
    )
