from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.models import init_db
from app.api.routes_auth import router as auth_router
from app.api.routes_tasks import router as tasks_router
from app.api.routes_agents import router as agents_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup / shutdown lifecycle hook."""
    await init_db()
    yield


app = FastAPI(
    title="HELIX API",
    description="Backend API for the HELIX (Hybrid Execution & Learning Intelligence eXperience) autonomous AI platform.",
    version="1.0.0",
    lifespan=lifespan,
)

# ── CORS ──────────────────────────────────────────────────────
cors_origins = getattr(settings, "CORS_ORIGINS", [])
if isinstance(cors_origins, str):
    import json
    try:
        cors_origins = json.loads(cors_origins)
    except Exception:
        cors_origins = [cors_origins]

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o for o in cors_origins if o != "*"],
    allow_origin_regex=r"https?://.*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────
app.include_router(auth_router)
app.include_router(tasks_router)
app.include_router(agents_router)


@app.get("/", tags=["Health"])
async def health_check():
    """Root health-check endpoint."""
    return {"status": "ok", "service": "HELIX API", "version": "1.0.0"}
