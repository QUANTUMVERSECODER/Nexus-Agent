from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel


class TaskCreate(BaseModel):
    goal: str


class TaskStepResponse(BaseModel):
    id: int
    step_name: str
    status: str

    class Config:
        from_attributes = True


class TaskResultResponse(BaseModel):
    id: int
    result_data: dict[str, Any]
    created_at: datetime

    class Config:
        from_attributes = True


class TaskResponse(BaseModel):
    id: int
    user_id: int
    goal: str
    status: str
    created_at: datetime
    steps: list[TaskStepResponse] = []
    results: list[TaskResultResponse] = []

    class Config:
        from_attributes = True


class TaskListResponse(BaseModel):
    id: int
    goal: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
