from __future__ import annotations

from tenacity import retry, stop_after_attempt, wait_fixed

from app.services.automation_service import fetch_page_content, search_and_collect, search_bing_images
from app.core.logging import get_logger

logger = get_logger("browser_agent")


@retry(stop=stop_after_attempt(3), wait=wait_fixed(2))
async def browse_url(url: str) -> str:
    """Navigate to a URL and return its HTML content. Retries up to 3 times."""
    logger.info(f"Browser agent navigating to: {url}")
    return await fetch_page_content(url)


@retry(stop=stop_after_attempt(3), wait=wait_fixed(2))
async def search_web(query: str) -> str:
    """Perform a web search for *query* and return the results HTML. Retries up to 3 times."""
    logger.info(f"Browser agent searching for: {query}")
    return await search_and_collect(query)


async def search_images(query: str) -> list[str]:
    """Search Bing Images for real image URLs."""
    logger.info(f"Browser agent fetching real images for: {query}")
    return await search_bing_images(query)
