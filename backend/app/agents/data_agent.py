from __future__ import annotations

import urllib.parse
from bs4 import BeautifulSoup

from app.core.logging import get_logger

logger = get_logger("data_agent")

# Minimum content length to be considered real search results (not a captcha)
_MIN_USEFUL_LENGTH = 500


def _is_captcha_or_empty(html: str) -> bool:
    """Check if HTML is a captcha/block page or too short to be useful."""
    if not html or len(html) < _MIN_USEFUL_LENGTH:
        return True
    # Common captcha signals
    lower = html.lower()
    captcha_signals = [
        "captcha", "robot", "blocked", "unusual traffic",
        "press and hold", "verify you are human", "access denied",
        "just a moment", "ddos protection",
    ]
    return any(sig in lower for sig in captcha_signals)


def _resolve_url(src: str | None) -> str | None:
    """Clean and resolve image src URLs, filtering base64 and tracking pixels."""
    if not src:
        return None
    src = src.strip()
    if src.startswith("data:") or len(src) < 15:
        return None
    if src.startswith("//"):
        src = "https:" + src
    elif src.startswith("/"):
        src = urllib.parse.urljoin("https://www.bing.com", src)
    
    if src.startswith("http://") or src.startswith("https://"):
        return src
    return None


def extract_images(html: str) -> list[dict]:
    """Extract standalone image records from search result HTML."""
    if _is_captcha_or_empty(html):
        return []

    soup = BeautifulSoup(html, "lxml")
    images: list[dict] = []
    seen_urls: set[str] = set()

    selectors = [
        ".b_algo", ".b_ans", ".result", ".g", "li.b_algo",
        "[data-product]", ".product", ".s-result-item", ".product-card",
    ]

    for selector in selectors:
        for item in soup.select(selector):
            for img in item.select("img"):
                w = img.get("width")
                h = img.get("height")
                if w and str(w).isdigit() and int(w) < 30:
                    continue
                if h and str(h).isdigit() and int(h) < 30:
                    continue

                raw_src = img.get("src") or img.get("data-src") or img.get("data-src-hq") or img.get("srcset")
                if raw_src and " " in raw_src:  # handle srcset
                    raw_src = raw_src.split()[0]
                clean_src = _resolve_url(raw_src)
                if clean_src and clean_src not in seen_urls:
                    seen_urls.add(clean_src)
                    alt = img.get("alt", "").strip() or "Search Result Image"
                    images.append({"name": alt, "image_url": clean_src})
                    if len(images) >= 15:
                        break
            if len(images) >= 15:
                break

    logger.info(f"Extracted {len(images)} standalone images from HTML")
    return images


def extract_products(html: str) -> list[dict]:
    """Extract structured product/result data from raw HTML content.

    Falls back gracefully if the HTML is a captcha or too short.
    Returns a list of dicts with keys: name, price, rating, link, image_url.
    """
    if _is_captcha_or_empty(html):
        logger.warning(f"HTML appears to be captcha/block page ({len(html)} chars) — skipping product extraction")
        return []

    soup = BeautifulSoup(html, "lxml")
    products: list[dict] = []

    # Generic heuristic: look for elements with common product/result-like attributes
    selectors = [
        "[data-product]", ".product", ".s-result-item", ".product-card",
        # Bing search result items
        ".b_algo", ".b_ans",
        # Generic search result containers
        ".result", ".g", "li.b_algo",
    ]
    for selector in selectors:
        for item in soup.select(selector):
            name_el = item.select_one("h2, h3, .product-title, [data-product-title], a")
            price_el = item.select_one(".price, .a-price .a-offscreen, [data-price], .product-price")
            rating_el = item.select_one(".rating, [data-rating], .a-icon-alt")
            link_el = item.select_one("a[href]")
            name = name_el.get_text(strip=True) if name_el else None
            price = price_el.get_text(strip=True) if price_el else None
            rating = rating_el.get_text(strip=True) if rating_el else None
            link = link_el.get("href", "") if link_el else None
            img_el = item.select_one("img")
            raw_img = (img_el.get("src") or img_el.get("data-src") or img_el.get("data-src-hq")) if img_el else None
            if raw_img and " " in raw_img:
                raw_img = raw_img.split()[0]
            image_url = _resolve_url(raw_img)

            if name and len(name) > 3:
                product_data = {"name": name, "price": price, "rating": rating, "link": link}
                if image_url:
                    product_data["image_url"] = image_url
                products.append(product_data)

    logger.info(f"Extracted {len(products)} products from HTML ({len(html)} chars)")
    return products


def extract_text_blocks(html: str) -> list[str]:
    """Extract meaningful text blocks from HTML for LLM analysis.

    Returns empty list if content looks like a captcha.
    """
    if _is_captcha_or_empty(html):
        logger.warning(f"HTML appears to be captcha/block page ({len(html)} chars) — returning empty text blocks for LLM fallback")
        return []

    soup = BeautifulSoup(html, "lxml")
    # Remove non-content elements
    for tag in soup(["script", "style", "nav", "footer", "header", "aside", "noscript"]):
        tag.decompose()

    text = soup.get_text(separator="\n", strip=True)
    # Keep meaningful lines, filter out navigation/single-word noise
    blocks = [
        line for line in text.splitlines()
        if len(line) > 40  # Must be a substantial sentence
    ]
    logger.info(f"Extracted {len(blocks)} text blocks ({len(html)} chars html)")
    return blocks[:80]  # Cap to avoid overwhelming LLM context
