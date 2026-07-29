from __future__ import annotations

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
        # Use NullPool for better compatibility with multiple short-lived event loops
        _engine = create_async_engine(
            settings.async_database_url, 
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
    """Create all tables (used at startup; prefer Alembic in production)."""
    try:
        engine = get_engine()
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    except Exception as e:
        import logging
        logging.getLogger("uvicorn").error(f"Database initialization warning: {e}")

# Export async_session for backwards compatibility in services
def async_session():
    return get_sessionmaker()()
