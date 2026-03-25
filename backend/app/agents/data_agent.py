from __future__ import annotations

from bs4 import BeautifulSoup

from app.core.logging import get_logger

logger = get_logger("data_agent")


def extract_products(html: str) -> list[dict]:
    """Extract structured product data from raw HTML content.

    Returns a list of dicts with keys: name, price, rating, link.
    """
    soup = BeautifulSoup(html, "lxml")
    products: list[dict] = []

    # Generic heuristic: look for elements with common product-like attributes
    for item in soup.select("[data-product], .product, .s-result-item, .product-card"):
        name_el = item.select_one("h2, h3, .product-title, [data-product-title]")
        price_el = item.select_one(".price, .a-price .a-offscreen, [data-price], .product-price")
        rating_el = item.select_one(".rating, [data-rating], .a-icon-alt")
        link_el = item.select_one("a[href]")

        name = name_el.get_text(strip=True) if name_el else None
        price = price_el.get_text(strip=True) if price_el else None
        rating = rating_el.get_text(strip=True) if rating_el else None
        link = link_el.get("href", "") if link_el else None

        if name:
            products.append(
                {"name": name, "price": price, "rating": rating, "link": link}
            )

    logger.info(f"Extracted {len(products)} products from HTML ({len(html)} chars)")
    return products


def extract_text_blocks(html: str) -> list[str]:
    """Extract meaningful text blocks from HTML for LLM analysis."""
    soup = BeautifulSoup(html, "lxml")
    # Remove script and style elements
    for tag in soup(["script", "style", "nav", "footer", "header"]):
        tag.decompose()
    text = soup.get_text(separator="\n", strip=True)
    blocks = [line for line in text.splitlines() if len(line) > 20]
    return blocks[:100]  # Cap to avoid overwhelming LLM context
