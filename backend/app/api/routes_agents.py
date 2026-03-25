from __future__ import annotations

from fastapi import APIRouter

router = APIRouter(prefix="/agents", tags=["Agents"])

SYSTEM_AGENTS = [
    {
        "name": "Planner Agent",
        "description": "Converts user goals into structured execution plans using LLM reasoning.",
        "status": "active",
    },
    {
        "name": "Browser Agent",
        "description": "Navigates websites, fills forms, and collects page content using headless Playwright.",
        "status": "active",
    },
    {
        "name": "Data Extraction Agent",
        "description": "Parses HTML and extracts structured data (product name, price, rating, link).",
        "status": "active",
    },
    {
        "name": "Analysis Agent",
        "description": "Analyzes structured data and produces recommendations using LLM reasoning.",
        "status": "active",
    },
]


@router.get("/")
async def list_agents():
    """Return the list of available system agents and their status."""
    return SYSTEM_AGENTS
