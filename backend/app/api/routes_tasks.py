from __future__ import annotations

import asyncio
import json
from typing import AsyncGenerator

from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sse_starlette.sse import EventSourceResponse

from app.core.security import get_current_user
from app.models.base import get_db, async_session
from app.models.task import Task, TaskStep
from app.schemas.task_schema import TaskCreate, TaskResponse, TaskListResponse
from app.workers.celery_worker import execute_task
from app.services.task_service import run_task_pipeline

from datetime import datetime, timezone, timedelta
from app.models.user import User

router = APIRouter(prefix="/tasks", tags=["Tasks"])


def dispatch_task_execution(task_id: int, background_tasks: BackgroundTasks):
    try:
        execute_task.delay(task_id)
    except Exception as e:
        import logging
        logging.getLogger("uvicorn").warning(f"Celery/Redis unavailable ({e}), executing via background task.")
        background_tasks.add_task(run_task_pipeline, task_id)


@router.post("/", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def create_task(
    payload: TaskCreate,
    background_tasks: BackgroundTasks,
    user_id: int = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Fetch user details
    user_res = await db.execute(select(User).where(User.id == user_id))
    user = user_res.scalars().first()

    # Rate limiting for Free tier users (3 tasks per 5 hours, admin and premium bypass)
    is_admin = user and user.email.lower() in ("admin@helix.com", "admin@nexus.com")
    if not user or (not user.is_premium and not is_admin):
        five_hours_ago = datetime.now(timezone.utc) - timedelta(hours=5)
        task_count_res = await db.execute(
            select(Task).where(Task.user_id == user_id, Task.created_at >= five_hours_ago)
        )
        recent_tasks = task_count_res.scalars().all()
        if len(recent_tasks) >= 3:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=(
                    "Rate limit reached! Free tier accounts are limited to 3 queries per 5 hours. "
                    "You can wait 5 hours or enter a promo pass key in Settings or in the popup to get PRO Access with zero limits!"
                ),
            )

    task = Task(user_id=user_id, goal=payload.goal, status="pending")
    db.add(task)
    await db.commit()
    await db.refresh(task)

    dispatch_task_execution(task.id, background_tasks)

    result = await db.execute(
        select(Task)
        .options(selectinload(Task.steps), selectinload(Task.results))
        .where(Task.id == task.id)
    )
    return result.scalars().first()


@router.get("/", response_model=list[TaskListResponse])
async def list_tasks(
    user_id: int = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        result = await db.execute(
            select(Task).where(Task.user_id == user_id).order_by(Task.created_at.desc())
        )
        return result.scalars().all()
    except Exception as e:
        import logging
        logging.getLogger("uvicorn").error(f"Error listing tasks: {e}")
        return []


@router.get("/{task_id}", response_model=TaskResponse)
async def get_task(
    task_id: int,
    user_id: int = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Task)
        .options(selectinload(Task.steps), selectinload(Task.results))
        .where(Task.id == task_id, Task.user_id == user_id)
    )
    task = result.scalars().first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: int,
    user_id: int = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Task).where(Task.id == task_id, Task.user_id == user_id)
    )
    task = result.scalars().first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    await db.delete(task)
    await db.commit()


@router.post("/{task_id}/cancel", status_code=status.HTTP_200_OK)
async def cancel_task(
    task_id: int,
    user_id: int = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Cancel a running or pending task."""
    result = await db.execute(
        select(Task).where(Task.id == task_id, Task.user_id == user_id)
    )
    task = result.scalars().first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task.status not in ("pending", "running"):
        raise HTTPException(status_code=400, detail=f"Cannot cancel task with status '{task.status}'")
    task.status = "failed"
    await db.commit()
    return {"message": "Task cancelled", "task_id": task_id}


@router.post("/{task_id}/retry", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def retry_task(
    task_id: int,
    background_tasks: BackgroundTasks,
    user_id: int = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new task with the same goal as a failed/completed task."""
    result = await db.execute(
        select(Task).where(Task.id == task_id, Task.user_id == user_id)
    )
    original = result.scalars().first()
    if not original:
        raise HTTPException(status_code=404, detail="Task not found")

    new_task = Task(user_id=user_id, goal=original.goal, status="pending")
    db.add(new_task)
    await db.commit()
    await db.refresh(new_task)

    dispatch_task_execution(new_task.id, background_tasks)

    result2 = await db.execute(
        select(Task)
        .options(selectinload(Task.steps), selectinload(Task.results))
        .where(Task.id == new_task.id)
    )
    return result2.scalars().first()


@router.get("/{task_id}/stream")
async def stream_task(
    task_id: int,
    user_id: int = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Task).where(Task.id == task_id, Task.user_id == user_id)
    )
    task = result.scalars().first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    async def event_generator() -> AsyncGenerator[str, None]:
        previous_status = None
        while True:
            async with async_session() as session:
                res = await session.execute(
                    select(Task)
                    .options(selectinload(Task.steps))
                    .where(Task.id == task_id)
                )
                current_task = res.scalars().first()
                if not current_task:
                    break

                current_status = {
                    "task_status": current_task.status,
                    "steps": [
                        {"id": s.id, "step_name": s.step_name, "status": s.status}
                        for s in current_task.steps
                    ],
                }

                if current_status != previous_status:
                    previous_status = current_status
                    yield json.dumps(current_status)

                if current_task.status in ("completed", "failed"):
                    break

            await asyncio.sleep(1)

    return EventSourceResponse(event_generator())
