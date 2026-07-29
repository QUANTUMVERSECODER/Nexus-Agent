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
    response_format: dict | None = None,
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
    if response_format:
        payload["response_format"] = response_format

    async with httpx.AsyncClient(timeout=60) as client:
        try:
            response = await client.post(settings.GROQ_API_URL, headers=headers, json=payload)
            if response.status_code != 200:
                try:
                    err_data = response.json()
                    failed_gen = err_data.get("error", {}).get("failed_generation")
                    if failed_gen:
                        logger.warning("Groq JSON mode failed validation; using failed_generation for auto-repair")
                        return failed_gen.strip()
                except Exception:
                    pass

                logger.error(f"Groq API Error {response.status_code}: {response.text}")
                response.raise_for_status()
            
            data = response.json()
            content = data["choices"][0]["message"]["content"]
            logger.info("LLM response received", extra={"tokens": data.get("usage", {})})
            return content.strip()
        except httpx.HTTPStatusError as e:
            logger.error(f"Groq API status error: {e.response.status_code} - {e.response.text}")
            raise
        except Exception as e:
            logger.error(f"Unexpected error calling Groq API: {str(e)}")
            raise


async def structured_completion(prompt: str, system_message: str = "") -> str:
    """Wrapper that enforces JSON mode and sanitizes the LLM output."""
    raw = await chat_completion(
        prompt,
        system_message=system_message,
        response_format={"type": "json_object"}
    )
    # Strip common markdown code fences if present
    for fence in ("```json", "```", "```text"):
        raw = raw.replace(fence, "")
    return raw.strip()
