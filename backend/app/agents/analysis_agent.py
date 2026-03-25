from __future__ import annotations

import json

from app.services.llm_service import structured_completion
from app.core.logging import get_logger

logger = get_logger("analysis_agent")


async def analyze_data(
    goal: str,
    extracted_data: list[dict],
) -> dict:
    """Use Groq LLM to analyze structured data and produce a recommendation.

    Returns a dict with keys: summary, recommendation, details.
    """
    system_message = (
        "You are an expert data analyst. Given a user's original goal and a set of "
        "extracted data (which might be search snippets or product info), produce a JSON object with keys 'summary', 'recommendation', "
        "and 'details'. \n\n"
        "IMPORTANT: If the extracted data appears to be a CAPTCHA, a block message, or empty, "
        "DO NOT just say you can't find it. Instead, use your own internal AI knowledge to "
        "provide the most accurate and helpful answer to the user's goal as a fallback. "
        "Provide a clear, actionable recommendation. \n"
        "Return ONLY valid JSON — no explanation, no markdown."
    )

    data_str = json.dumps(extracted_data[:30], indent=2)  # Cap context size
    prompt = f"User goal: {goal}\n\nExtracted data (if any):\n{data_str}\n\nAnalysis:"

    raw = await structured_completion(prompt, system_message=system_message)

    try:
        result = json.loads(raw)
        if isinstance(result, dict):
            logger.info("Analysis complete")
            return result
    except json.JSONDecodeError:
        logger.warning("LLM returned non-JSON analysis; wrapping as plain text")

    return {
        "summary": raw[:500],
        "recommendation": raw,
        "details": extracted_data,
    }
