from __future__ import annotations

import httpx
import asyncio
import urllib.parse

from playwright.async_api import async_playwright, Page

import re
from app.core.logging import get_logger

logger = get_logger("automation_service")

# Realistic browser headers to avoid blocks
BROWSER_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "DNT": "1",
    "Connection": "keep-alive",
    "Upgrade-Insecure-Requests": "1",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "none",
    "Cache-Control": "max-age=0",
}


async def search_bing_images(query: str) -> list[str]:
    """Search Bing Images and extract real image URLs (murls)."""
    try:
        url = f"https://www.bing.com/images/search?q={urllib.parse.quote(query)}&form=HDRSC2"
        async with httpx.AsyncClient(timeout=10, follow_redirects=True, verify=False) as client:
            r = await client.get(url, headers=BROWSER_HEADERS)
            if r.status_code == 200:
                murls = re.findall(r'murl&quot;:&quot;(https?://[^&]+)&quot;', r.text)
                clean_urls = [u for u in murls if u.startswith("http") and not u.lower().endswith(".svg") and len(u) < 400]
                logger.info(f"Bing Images extracted {len(clean_urls)} real image URLs for: {query[:50]}")
                return clean_urls[:10]
    except Exception as e:
        logger.warning(f"Bing Image search failed: {e}")
    return []


async def _try_bing(query: str, client: httpx.AsyncClient) -> str | None:
    """Search Bing and return page HTML."""
    try:
        url = f"https://www.bing.com/search?q={urllib.parse.quote(query)}&form=QBLH"
        r = await client.get(url, headers=BROWSER_HEADERS, timeout=20, follow_redirects=True)
        if r.status_code == 200 and len(r.text) > 1000:
            logger.info(f"Bing returned {len(r.text)} chars")
            return r.text
    except Exception as e:
        logger.warning(f"Bing search failed: {e}")
    return None


async def _try_duckduckgo(query: str, client: httpx.AsyncClient) -> str | None:
    """Search DuckDuckGo via POST (more reliable than GET)."""
    try:
        # First get a token
        r = await client.get(
            "https://duckduckgo.com/",
            headers=BROWSER_HEADERS,
            timeout=10,
            follow_redirects=True,
        )
        # Use POST to DDG lite
        headers = {**BROWSER_HEADERS, "Content-Type": "application/x-www-form-urlencoded", "Referer": "https://duckduckgo.com/"}
        data = {"q": query, "b": "", "kl": ""}
        r2 = await client.post(
            "https://lite.duckduckgo.com/lite/",
            headers=headers,
            data=data,
            timeout=20,
            follow_redirects=True,
        )
        if r2.status_code == 200 and len(r2.text) > 1000:
            logger.info(f"DuckDuckGo returned {len(r2.text)} chars")
            return r2.text
    except Exception as e:
        logger.warning(f"DuckDuckGo search failed: {e}")
    return None


async def _try_searx(query: str, client: httpx.AsyncClient) -> str | None:
    """Try a public SearXNG instance."""
    instances = [
        "https://searx.be/search",
        "https://search.bus-hit.me/search",
    ]
    for base in instances:
        try:
            url = f"{base}?q={urllib.parse.quote(query)}&format=html&engines=google,bing,duckduckgo"
            r = await client.get(url, headers=BROWSER_HEADERS, timeout=15, follow_redirects=True)
            if r.status_code == 200 and len(r.text) > 1000:
                logger.info(f"SearX ({base}) returned {len(r.text)} chars")
                return r.text
        except Exception as e:
            logger.warning(f"SearX {base} failed: {e}")
    return None


async def search_web_httpx(query: str) -> str:
    """
    Multi-engine web search using httpx (no browser needed).
    Tries Bing → DuckDuckGo → SearX in order, returns the first successful result.
    """
    logger.info(f"Starting concurrent multi-engine search for: {query[:80]}")
    async with httpx.AsyncClient(
        timeout=15,  # Reduced timeout since we run concurrently
        follow_redirects=True,
        verify=False,
    ) as client:
        # Run engines concurrently and return the first one that succeeds
        tasks = [
            asyncio.create_task(_try_bing(query, client)),
            asyncio.create_task(_try_duckduckgo(query, client)),
            asyncio.create_task(_try_searx(query, client)),
        ]
        
        for coro in asyncio.as_completed(tasks):
            try:
                result = await coro
                if result:
                    # Cancel remaining tasks
                    for t in tasks:
                        if not t.done():
                            t.cancel()
                    return result
            except Exception as e:
                logger.warning(f"Engine task failed: {e}")

    # All engines failed — return empty string so analysis_agent uses LLM fallback
    logger.error("All search engines failed — returning empty content for LLM fallback")
    return ""


async def fetch_page_content(url: str) -> str:
    """Launch a headless Chromium browser, navigate to *url*, and return the full page HTML."""
    logger.info(f"Navigating to {url}")
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(
            headless=True,
            args=["--disable-blink-features=AutomationControlled", "--no-sandbox"],
        )
        context = await browser.new_context(
            user_agent=BROWSER_HEADERS["User-Agent"],
            viewport={"width": 1280, "height": 720},
            extra_http_headers={
                "Accept-Language": "en-US,en;q=0.9",
                "Referer": "https://www.google.com/",
            },
        )
        page: Page = await context.new_page()
        try:
            await page.goto(url, wait_until="networkidle", timeout=30_000)
            content = await page.content()
            logger.info(f"Page loaded: {url} ({len(content)} chars)")
            return content
        except Exception as exc:
            logger.error(f"Browser navigation failed for {url}: {exc}")
            raise
        finally:
            await browser.close()


async def search_and_collect(query: str) -> str:
    """
    Primary web search entry point.
    Uses fast httpx-based multi-engine search first (no browser overhead),
    with Playwright as a last resort for specific URLs.
    """
    return await search_web_httpx(query)
