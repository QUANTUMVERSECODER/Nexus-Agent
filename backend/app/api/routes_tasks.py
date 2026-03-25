from __future__ import annotations

import asyncio
import json
from typing import AsyncGenerator

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sse_starlette.sse import EventSourceResponse

from app.core.security import get_current_user
from app.models.base import get_db
from app.models.task import Task, TaskStep
from app.schemas.task_schema import TaskCreate, TaskResponse, TaskListResponse
from app.workers.celery_worker import execute_task

router = APIRouter(prefix="/tasks", tags=["Tasks"])


@router.post("/", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def create_task(
    payload: TaskCreate,
    user_id: int = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new AI task and dispatch it to the Celery worker."""
    task = Task(user_id=user_id, goal=payload.goal, status="pending")
    db.add(task)
    await db.commit()
    await db.refresh(task)

    # Dispatch to Celery worker
    execute_task.delay(task.id)

    # Reload with relationships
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
    """List all tasks for the authenticated user."""
    result = await db.execute(
        select(Task).where(Task.user_id == user_id).order_by(Task.created_at.desc())
    )
    return result.scalars().all()


@router.get("/{task_id}", response_model=TaskResponse)
async def get_task(
    task_id: int,
    user_id: int = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get full details for a single task including steps and results."""
    result = await db.execute(
        select(Task)
        .options(selectinload(Task.steps), selectinload(Task.results))
        .where(Task.id == task_id, Task.user_id == user_id)
    )
    task = result.scalars().first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.get("/{task_id}/stream")
async def stream_task(
    task_id: int,
    user_id: int = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """SSE endpoint: stream real-time task status updates to the frontend."""
    # Verify task belongs to user
    result = await db.execute(
        select(Task).where(Task.id == task_id, Task.user_id == user_id)
    )
    task = result.scalars().first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    async def event_generator() -> AsyncGenerator[str, None]:
        previous_status = None
        while True:
            async with db.begin():
                res = await db.execute(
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
                        {"name": s.step_name, "status": s.status}
                        for s in current_task.steps
                    ],
                }

                if current_status != previous_status:
                    previous_status = current_status
                    yield json.dumps(current_status)

                if current_task.status in ("completed", "failed"):
                    break

            await asyncio.sleep(2)

    return EventSourceResponse(event_generator())
