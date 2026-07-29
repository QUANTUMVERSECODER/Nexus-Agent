from __future__ import annotations

import os
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy.pool import NullPool

from app.core.config import settings

# For the API (FastAPI), a pool is good. 
# For the Worker (Celery + asyncio.run), NullPool is safer to avoid loop-bound connection issues.
# We'll use a lazy engine getter to ensure it's created in the current loop.

_engine = None
_sessionmaker = None

def get_engine():
    global _engine
    if _engine is None:
        url = settings.async_database_url
        # If default local postgres URL is present in production without valid remote host, default to SQLite
        if ("postgres:5432" in url or "localhost:543" in url or "127.0.0.1" in url) and not os.getenv("DATABASE_URL"):
            url = "sqlite+aiosqlite:///./nexus.db"

        _engine = create_async_engine(
            url, 
            echo=False, 
            future=True,
            poolclass=NullPool
        )
    return _engine

def get_sessionmaker():
    global _sessionmaker
    if _sessionmaker is None:
        _sessionmaker = async_sessionmaker(
            get_engine(), 
            class_=AsyncSession, 
            expire_on_commit=False
        )
    return _sessionmaker

class Base(DeclarativeBase):
    """Declarative base for all ORM models."""
    pass

async def get_db() -> AsyncSession:  # type: ignore[misc]
    """FastAPI dependency that yields an async DB session."""
    session_factory = get_sessionmaker()
    async with session_factory() as session:
        yield session

async def init_db() -> None:
    """Create all tables at startup (falls back to SQLite if PostgreSQL is unreachable)."""
    global _engine, _sessionmaker
    engine = get_engine()
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    except Exception as e:
        import logging
        logging.getLogger("uvicorn").warning(f"Database connection failed ({e}), falling back to SQLite.")
        try:
            _engine = create_async_engine(
                "sqlite+aiosqlite:///./nexus.db",
                echo=False,
                future=True,
                poolclass=NullPool
            )
            _sessionmaker = async_sessionmaker(
                _engine,
                class_=AsyncSession,
                expire_on_commit=False
            )
            async with _engine.begin() as conn:
                await conn.run_sync(Base.metadata.create_all)
            logging.getLogger("uvicorn").info("Successfully initialized SQLite fallback database.")
        except Exception as fallback_err:
            logging.getLogger("uvicorn").error(f"Fallback database initialization error: {fallback_err}")

# Export async_session for backwards compatibility in services
def async_session():
    return get_sessionmaker()()
