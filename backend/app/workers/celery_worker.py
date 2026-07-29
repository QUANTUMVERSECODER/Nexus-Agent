from __future__ import annotations

import asyncio

from celery import Celery

from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger("celery_worker")

celery_app = Celery(
    "nexusagent",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
)


@celery_app.task(name="execute_task", bind=True, max_retries=2, time_limit=300, soft_time_limit=270)
def execute_task(self, task_id: int) -> dict:
    """Celery task that runs the full agent pipeline for a given task ID.

    Bridges sync Celery with our async pipeline via asyncio.run().
    """
    from app.services.task_service import run_task_pipeline

    logger.info(f"Worker picked up task {task_id}")
    try:
        asyncio.run(run_task_pipeline(task_id))
        return {"task_id": task_id, "status": "completed"}
    except Exception as exc:
        logger.error(f"Worker failed for task {task_id}: {exc}")
        raise self.retry(exc=exc, countdown=10)
