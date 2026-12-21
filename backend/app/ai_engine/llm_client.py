import json
import re
from typing import Type, TypeVar
import httpx
from pydantic import BaseModel, ValidationError

from app.core.config import get_settings

T = TypeVar("T", bound=BaseModel)


class AIConfigurationError(RuntimeError):
    """Raised when no LLM provider API key is configured."""


class AIProviderError(RuntimeError):
    """Raised when an external LLM request fails or returns invalid structured JSON."""


def _strip_json_fences(raw: str) -> str:
    cleaned = raw.strip()
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned, re.IGNORECASE)
    if fence_match:
        cleaned = fence_match.group(1).strip()
    return cleaned


class LLMClient:
    """Configurable async LLM client supporting Gemini, OpenAI, and OpenAI-compatible APIs."""

    def __init__(
        self,
        override_key: str | None = None,
        override_provider: str | None = None,
        override_model: str | None = None,
    ):
        self.settings = get_settings()
        provider, api_key = self.settings.resolve_llm_key(override_key, override_provider)
        self.provider = provider
        self.api_key = api_key
        self.model = (override_model or self.settings.llm_model).strip()
        if self.provider == "openai" and self.model.startswith("gemini"):
            self.model = "gpt-4o-mini"

    def is_configured(self) -> bool:
        return bool(self.api_key)

    async def generate_structured(
        self,
        system_prompt: str,
        user_prompt: str,
        response_schema: Type[T],
        temperature: float = 0.3,
    ) -> T:
        if not self.api_key:
            raise AIConfigurationError(
                "LLM API credentials are not configured. Set GEMINI_API_KEY or OPENAI_API_KEY in .env, "
                "or provide a session key in Settings -> AI Provider."
            )

        schema_json = json.dumps(response_schema.model_json_schema(), indent=2)
        strict_system = (
            f"{system_prompt}\n\n"
            "CRITICAL OUTPUT CONTRACT:\n"
            "- Return ONLY valid JSON matching the JSON Schema below.\n"
            "- Do NOT include markdown prose before or after the JSON.\n"
            f"JSON Schema:\n{schema_json}"
        )

        if self.provider == "gemini":
            raw_text = await self._call_gemini(strict_system, user_prompt, temperature)
        elif self.provider in ("openai", "openai_compatible"):
            raw_text = await self._call_openai_compatible(
                strict_system, user_prompt, temperature
            )
        else:
            raise AIConfigurationError(f"Unsupported LLM_PROVIDER: {self.provider}")

        cleaned = _strip_json_fences(raw_text)
        try:
            parsed = json.loads(cleaned)
        except json.JSONDecodeError as exc:
            raise AIProviderError(f"LLM returned malformed JSON: {exc}") from exc

        try:
            return response_schema.model_validate(parsed)
        except ValidationError as exc:
            raise AIProviderError(f"LLM JSON failed schema validation: {exc}") from exc

    async def _call_gemini(
        self, system_prompt: str, user_prompt: str, temperature: float
    ) -> str:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.model}:generateContent"
        )
        payload = {
            "system_instruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
            "generationConfig": {
                "temperature": temperature,
                "responseMimeType": "application/json",
            },
        }
        headers = {
            "Content-Type": "application/json",
            "x-goog-api-key": self.api_key,
        }
        async with httpx.AsyncClient(timeout=self.settings.llm_timeout_seconds) as client:
            resp = await client.post(url, headers=headers, json=payload)
        if resp.status_code >= 400:
            raise AIProviderError(
                f"Gemini API error ({resp.status_code}): {resp.text[:400]}"
            )
        data = resp.json()
        try:
            return data["candidates"][0]["content"]["parts"][0]["text"]
        except (KeyError, IndexError, TypeError) as exc:
            raise AIProviderError(f"Unexpected Gemini response payload: {data}") from exc

    async def _call_openai_compatible(
        self, system_prompt: str, user_prompt: str, temperature: float
    ) -> str:
        base_url = (
            self.settings.llm_base_url.rstrip("/")
            if self.settings.llm_base_url
            else "https://api.openai.com/v1"
        )
        url = f"{base_url}/chat/completions"
        payload = {
            "model": self.model,
            "temperature": temperature,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.api_key}",
        }
        async with httpx.AsyncClient(timeout=self.settings.llm_timeout_seconds) as client:
            resp = await client.post(url, headers=headers, json=payload)
        if resp.status_code >= 400:
            raise AIProviderError(
                f"LLM API error ({resp.status_code}): {resp.text[:400]}"
            )
        data = resp.json()
        try:
            return data["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError) as exc:
            raise AIProviderError(f"Unexpected OpenAI-compatible payload: {data}") from exc
