from __future__ import annotations

import os

from pydantic_settings import BaseSettings
from dotenv import load_dotenv

load_dotenv()


class Settings(BaseSettings):
    """Application-wide configuration loaded from environment variables."""

    # ── Database ──────────────────────────────────────────────
    DATABASE_URL: str = "sqlite+aiosqlite:///./nexus.db"

    @property
    def async_database_url(self) -> str:
        url = self.DATABASE_URL
        if url.startswith("postgres://"):
            return url.replace("postgres://", "postgresql+asyncpg://", 1)
        elif url.startswith("postgresql://") and not url.startswith("postgresql+asyncpg://"):
            return url.replace("postgresql://", "postgresql+asyncpg://", 1)
        return url

    # ── Redis / Celery ────────────────────────────────────────
    REDIS_URL: str = "redis://redis:6379/0"

    # ── JWT ───────────────────────────────────────────────────
    SECRET_KEY: str = "change-me"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # ── Groq LLM ─────────────────────────────────────────────
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "llama-3.3-70b-versatile"
    GROQ_API_URL: str = "https://api.groq.com/openai/v1/chat/completions"

    # ── CORS ──────────────────────────────────────────────────
    CORS_ORIGINS: list[str] = ["http://localhost:3000"]

    model_config = {
        "env_file": ".env",
        "extra": "ignore"
    }

settings = Settings()

# Diagnostic log to verify API key presence (masked)
if not settings.GROQ_API_KEY:
    import logging
    logging.getLogger("uvicorn").warning("GROQ_API_KEY is NOT set in settings!")
else:
    key_hint = f"{settings.GROQ_API_KEY[:6]}...{settings.GROQ_API_KEY[-4:]}"
    import logging
    logging.getLogger("uvicorn").info(f"GROQ_API_KEY loaded successfully. Hint: {key_hint}")
