from __future__ import annotations

from playwright.async_api import async_playwright, Page

from app.core.logging import get_logger

logger = get_logger("automation_service")


async def fetch_page_content(url: str) -> str:
    """Launch a headless Chromium browser, navigate to *url*, and return the full page HTML."""
    logger.info(f"Navigating to {url}")
    async with async_playwright() as pw:
        # Launch with some common arguments to avoid detection
        browser = await pw.chromium.launch(headless=True, args=["--disable-blink-features=AutomationControlled"])
        context = await browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
            viewport={"width": 1280, "height": 720},
            extra_http_headers={
                "Accept-Language": "en-US,en;q=0.9",
                "Referer": "https://www.google.com/",
            }
        )
        page: Page = await context.new_page()
        try:
            # Randomize a bit of delay if needed, but for now just go
            await page.goto(url, wait_until="networkidle", timeout=30_000)
            content = await page.content()
            logger.info(f"Page loaded: {url} ({len(content)} chars)")
            return content
        except Exception as exc:
            logger.error(f"Browser navigation failed for {url}: {exc}")
            raise
        finally:
            await browser.close()


async def search_and_collect(query: str, search_engine: str = "https://html.duckduckgo.com/html/?q=") -> str:
    """Perform a search query and return the results page HTML. 
    Defaults to DuckDuckGo HTML which is bot-friendly.
    """
    url = f"{search_engine}{query.replace(' ', '+')}"
    return await fetch_page_content(url)
