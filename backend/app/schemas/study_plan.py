from datetime import datetime

from pydantic import BaseModel


class StudyPlanGenerateRequest(BaseModel):
    material_id: int
    goal: str
    available_time: str


class StudyPlanResponse(BaseModel):
    id: int
    material_id: int | None = None
    material_title: str
    goal: str
    available_time: str
    plan_text: str
    created_at: datetime
