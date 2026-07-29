from __future__ import annotations

import json

from app.services.llm_service import structured_completion
from app.core.logging import get_logger

logger = get_logger("planner_agent")


async def generate_plan(goal: str) -> list[str]:
    """Use Groq LLM to convert a user goal into an ordered list of execution steps.

    Returns a list of step description strings.
    """
    system_message = (
        "You are an elite, top-tier AI planner (e.g., McKinsey). Given a user's research goal, "
        "produce a JSON array of 5-7 highly professional, technical, and analytical step strings that "
        "an automated system will execute sequentially. "
        "Use strong verbs and consultant-like terminology (e.g., 'Aggregating quantitative metrics...', "
        "'Cross-referencing verified sources...', 'Synthesizing final executive summary...'). "
        "Return ONLY a valid JSON array of strings — no explanation, no markdown."
    )
    prompt = f"User goal: {goal}"

    raw = await structured_completion(prompt, system_message=system_message)

    try:
        data = json.loads(raw)
        if isinstance(data, list):
            logger.info(f"Generated {len(data)} steps (list) for goal: {goal[:80]}")
            return [str(s).strip() for s in data if str(s).strip()]
        elif isinstance(data, dict):
            for key in ["steps", "plan", "execution_plan", "items", "tasks"]:
                if key in data and isinstance(data[key], list):
                    logger.info(f"Generated {len(data[key])} steps (dict.{key}) for goal: {goal[:80]}")
                    return [str(s).strip() for s in data[key] if str(s).strip()]
            for val in data.values():
                if isinstance(val, list):
                    logger.info(f"Generated {len(val)} steps (dict.value) for goal: {goal[:80]}")
                    return [str(s).strip() for s in val if str(s).strip()]
    except Exception as err:
        logger.warning(f"LLM json parse error ({err}); falling back to line-split parsing")

    # Fallback: split by newlines and clean up
    lines = [
        line.strip().lstrip("0123456789.-*) ").strip('"\'')
        for line in raw.splitlines()
        if line.strip() and not line.strip().startswith(("{", "}", "[", "]", '"steps"'))
    ]
    logger.info(f"Fallback parsed {len(lines)} steps for goal: {goal[:80]}")
    return lines
