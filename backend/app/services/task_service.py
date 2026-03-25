from __future__ import annotations

import asyncio

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.models.base import async_session
from app.models.task import Task, TaskStep
from app.models.task_result import TaskResult
from app.agents.planner_agent import generate_plan
from app.agents.browser_agent import search_web
from app.agents.data_agent import extract_products, extract_text_blocks
from app.agents.analysis_agent import analyze_data
from app.core.logging import get_logger

logger = get_logger("task_service")


async def run_task_pipeline(task_id: int) -> None:
    """Execute the full agent pipeline for a given task.

    Flow: Planner → Browser → Data Extraction → Analysis → Result
    """
    async with async_session() as db:
        # ── Load task ─────────────────────────────────────────
        result = await db.execute(select(Task).where(Task.id == task_id))
        task = result.scalars().first()
        if not task:
            logger.error(f"Task {task_id} not found")
            return

        task.status = "running"
        await db.commit()

        try:
            # ── Step 1: Planning ──────────────────────────────
            plan_step = TaskStep(task_id=task_id, step_name="Planning Task", status="running")
            db.add(plan_step)
            await db.commit()

            steps = await generate_plan(task.goal)
            plan_step.status = "completed"
            await db.commit()

            # Persist generated sub-steps
            for step_name in steps:
                db.add(TaskStep(task_id=task_id, step_name=step_name, status="pending"))
            await db.commit()

            # ── Step 2: Browsing ──────────────────────────────
            browse_step = TaskStep(task_id=task_id, step_name="Searching Websites", status="running")
            db.add(browse_step)
            await db.commit()

            html_content = await search_web(task.goal)
            browse_step.status = "completed"
            await db.commit()

            # ── Step 3: Data Extraction ───────────────────────
            extract_step = TaskStep(task_id=task_id, step_name="Extracting Data", status="running")
            db.add(extract_step)
            await db.commit()

            products = extract_products(html_content)
            if not products:
                # Fallback: extract raw text blocks for analysis
                text_blocks = extract_text_blocks(html_content)
                products = [{"content": block} for block in text_blocks[:20]]

            extract_step.status = "completed"
            await db.commit()

            # ── Step 4: Analysis ──────────────────────────────
            analysis_step = TaskStep(task_id=task_id, step_name="Analyzing Results", status="running")
            db.add(analysis_step)
            await db.commit()

            analysis = await analyze_data(task.goal, products)
            analysis_step.status = "completed"
            await db.commit()

            # ── Step 5: Save Result ───────────────────────────
            report_step = TaskStep(task_id=task_id, step_name="Generating Report", status="running")
            db.add(report_step)
            await db.commit()

            task_result = TaskResult(
                task_id=task_id,
                result_data={
                    "plan": steps,
                    "extracted_items": len(products),
                    "analysis": analysis,
                },
            )
            db.add(task_result)
            report_step.status = "completed"
            task.status = "completed"
            await db.commit()

            logger.info(f"Task {task_id} completed successfully")

        except Exception as exc:
            logger.error(f"Task {task_id} failed: {exc}")
            task.status = "failed"
            await db.commit()
            raise
