from __future__ import annotations

import httpx
from tenacity import retry, stop_after_attempt, wait_exponential

from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger("llm_service")


@retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=10))
async def chat_completion(
    prompt: str,
    system_message: str = "You are a helpful AI assistant.",
    temperature: float = 0.3,
    max_tokens: int = 2048,
) -> str:
    """Send a prompt to the Groq API and return the assistant's reply.

    Retries up to 3 times with exponential backoff on failure.
    """
    headers = {
        "Authorization": f"Bearer {settings.GROQ_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": settings.GROQ_MODEL,
        "messages": [
            {"role": "system", "content": system_message},
            {"role": "user", "content": prompt},
        ],
        "temperature": temperature,
        "max_tokens": max_tokens,
    }

    async with httpx.AsyncClient(timeout=60) as client:
        response = await client.post(settings.GROQ_API_URL, headers=headers, json=payload)
        response.raise_for_status()
        data = response.json()
        content = data["choices"][0]["message"]["content"]
        logger.info("LLM response received", extra={"tokens": data.get("usage", {})})
        return content.strip()


async def structured_completion(prompt: str, system_message: str = "") -> str:
    """Wrapper that sanitizes the LLM output (strips markdown fences, etc.)."""
    raw = await chat_completion(prompt, system_message=system_message)
    # Strip common markdown code fences
    for fence in ("```json", "```", "```text"):
        raw = raw.replace(fence, "")
    return raw.strip()
