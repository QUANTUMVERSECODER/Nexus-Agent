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
        "You are a task planning agent. Given a user's goal, produce a JSON array of "
        "concise step strings that an automated system should execute sequentially. "
        "Return ONLY a valid JSON array of strings — no explanation, no markdown."
    )
    prompt = f"User goal: {goal}"

    raw = await structured_completion(prompt, system_message=system_message)

    try:
        steps = json.loads(raw)
        if isinstance(steps, list):
            logger.info(f"Generated {len(steps)} steps for goal: {goal[:80]}")
            return [str(s) for s in steps]
    except json.JSONDecodeError:
        logger.warning("LLM returned non-JSON; falling back to line-split parsing")

    # Fallback: split by newlines and clean up
    lines = [line.strip().lstrip("0123456789.-) ") for line in raw.splitlines() if line.strip()]
    logger.info(f"Fallback parsed {len(lines)} steps for goal: {goal[:80]}")
    return lines
