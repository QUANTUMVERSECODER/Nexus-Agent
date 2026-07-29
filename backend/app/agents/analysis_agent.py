from __future__ import annotations

import json
import re

from app.services.llm_service import structured_completion
from app.core.logging import get_logger

logger = get_logger("analysis_agent")


def _fix_unquoted_strings(json_str: str) -> str:
    """Repair JSON strings where the LLM omitted surrounding double quotes."""
    def replacer(match):
        key = match.group(1)
        val = match.group(2).strip()
        if (val.startswith('"') and val.endswith('"')) or val in ("true", "false", "null") or re.match(r"^-?\d+(\.\d+)?$", val):
            return f'"{key}": {val}'
        val_clean = val.replace('"', '\\"')
        return f'"{key}": "{val_clean}"'

    return re.sub(r'"([^"]+)"\s*:\s*([^,\{\}\[\]\n]+)', replacer, json_str)


def _clean_and_parse_json(raw: str) -> dict | None:
    """Robustly extract and parse JSON object from LLM response string."""
    if not raw:
        return None
    cleaned = raw.strip()
    if "```" in cleaned:
        cleaned = re.sub(r"```(?:json)?", "", cleaned).strip()

    start = cleaned.find("{")
    end = cleaned.rfind("}")
    
    if start == -1 or end == -1 or end <= start:
        # LLM returned JSON key-values without outer braces, e.g. "summary": "...", "recommendation": "..."
        if ":" in cleaned:
            cleaned = "{\n" + cleaned + "\n}"
            start = 0
            end = len(cleaned) - 1

    if start != -1 and end != -1 and end > start:
        candidate = cleaned[start : end + 1]
        
        # Strategy 1: Direct load
        try:
            val = json.loads(candidate)
            if isinstance(val, dict):
                return val
        except Exception:
            pass

        # Strategy 2: Fix unquoted string values
        candidate_quoted = _fix_unquoted_strings(candidate)
        try:
            val = json.loads(candidate_quoted)
            if isinstance(val, dict):
                return val
        except Exception:
            pass

        # Strategy 3: Remove trailing commas
        candidate_fixed = re.sub(r",\s*([\}\]])", r"\1", candidate_quoted)
        try:
            val = json.loads(candidate_fixed)
            if isinstance(val, dict):
                return val
        except Exception:
            pass

        # Strategy 4: Replace unescaped newlines inside strings
        candidate_no_newlines = re.sub(r'(?<!\\)\n', ' ', candidate_fixed)
        try:
            val = json.loads(candidate_no_newlines)
            if isinstance(val, dict):
                return val
        except Exception:
            pass

    return None


async def analyze_data(
    goal: str,
    extracted_data: list[dict],
) -> dict:
    """Use Groq LLM to analyze structured data and produce a recommendation.

    Returns a dict with keys: summary, recommendation, details.
    """
    # Collect all image URLs present in extracted_data
    available_images = [
        item["image_url"] for item in extracted_data
        if isinstance(item, dict) and "image_url" in item and item["image_url"]
    ]

    has_real_data = bool(extracted_data and len(extracted_data) > 0)

    if has_real_data:
        # Sanitize items for LLM prompt string, excluding heavy raw text blocks
        clean_extracted = []
        for item in extracted_data[:20]:
            if isinstance(item, dict) and "content" not in item:
                clean_extracted.append(item)
        
        data_str = json.dumps(clean_extracted if clean_extracted else extracted_data[:15], indent=2)
        if len(data_str) > 6000:
            data_str = data_str[:6000] + "\n... [truncated]"
        data_section = f"Extracted web data:\n{data_str}"
    else:
        data_section = (
            "Note: No web data was retrieved. "
            "Use your internal knowledge to answer the goal comprehensively with exact prices and specs."
        )

    system_message = (
        "You are a world-class research analyst who ALWAYS provides concrete, specific answers. "
        "Given a user's goal and optionally extracted web data, produce a comprehensive JSON analysis.\n\n"
        "Output a strictly valid JSON object with EXACTLY these keys:\n"
        "- 'summary': A detailed 3-5 sentence executive summary with SPECIFIC facts, numbers, prices, and names (string)\n"
        "- 'recommendation': A bold, opinionated, actionable recommendation naming the BEST specific choice (string)\n"
        "- 'details': An Array of Objects — each object representing a specific entity with keys 'Name', 'Description', 'Price / Cost'\n\n"
        "ABSOLUTE JSON FORMATTING RULES (VIOLATION = FAILURE):\n"
        "1. DOUBLE QUOTES MANDATORY — Every single string value MUST be wrapped in double quotes (\"). Example: \"summary\": \"The iPhone 13 costs $799.\". Never omit double quotes around text.\n"
        "2. STRICT JSON ONLY — Do NOT write introductory conversational text like 'Here is the JSON'. Start directly with '{' and end with '}'.\n"
        "3. BANNED PHRASES — You must NEVER output ANY of these: 'insufficient data', 'not available', "
        "'check the official website', 'visit', 'refer to', 'consult', 'I cannot', 'I don't have', "
        "'as of my knowledge cutoff', 'prices may vary', 'for the latest'. "
        "If you use ANY banned phrase, you have FAILED.\n"
        "4. USE YOUR KNOWLEDGE — You are trained on vast data. If the web scrape is empty or noisy, "
        "you MUST answer from your training data with real prices (MSRP, street price ranges), "
        "real specs, real brand names, real model numbers. NEVER say you don't know.\n"
        "5. DETAILS FORMAT — 'details' MUST be an Array of 3-8 Objects. Each object MUST have keys: "
        "'Name' (exact product/entity name), 'Description' (2-3 sentences), 'Price / Cost' (actual dollar amounts or ranges). "
        "Optional keys: 'Key Features', 'Pros', 'Cons', 'image_url'.\n"
        "6. IMAGES — If any input item has 'image_url', copy it EXACTLY into the output object."
    )

    prompt = (
        f"User research goal: {goal}\n\n"
        f"{data_section}\n\n"
        f"Produce a comprehensive analysis JSON:"
    )

    raw = await structured_completion(prompt, system_message=system_message)
    parsed = _clean_and_parse_json(raw)

    if parsed and isinstance(parsed, dict):
        summary = str(parsed.get("summary", "Analysis complete."))
        recommendation = str(parsed.get("recommendation", ""))
        raw_details = parsed.get("details", [])

        # Normalize details to a list of objects
        details = []
        if isinstance(raw_details, list):
            details = [d for d in raw_details if isinstance(d, dict)]
        elif isinstance(raw_details, dict):
            for k, v in raw_details.items():
                if isinstance(v, dict):
                    v.setdefault("Name", str(k).replace("_", " ").title())
                    details.append(v)
                else:
                    details.append({"Name": str(k).replace("_", " ").title(), "Value": str(v)})

        if not details:
            details = extracted_data[:10]

        # Attach real image URLs to details array if not already present
        if available_images and isinstance(details, list):
            for idx, item in enumerate(details):
                if isinstance(item, dict) and "image_url" not in item:
                    if idx < len(available_images):
                        item["image_url"] = available_images[idx]

        logger.info("Analysis successfully parsed and image URLs attached")
        return {
            "summary": summary,
            "recommendation": recommendation,
            "details": details,
        }

    logger.warning("LLM returned non-standard JSON; extracting fallback fields")
    # Clean fallback when JSON parsing fails
    clean_summary = raw[:400].replace("{", "").replace("}", "").strip() if raw else "Analysis complete."
    return {
        "summary": clean_summary,
        "recommendation": "Review the detailed comparison grid below for optimal selection.",
        "details": extracted_data[:10],
    }
