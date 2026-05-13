from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class AskRequest(BaseModel):
    material_id: int
    question: str


class AskSourceResponse(BaseModel):
    chunk_id: int | None = None
    chunk_index: int | None = None
    text_preview: str
    distance: float | None = None
    metadata: dict = Field(default_factory=dict)


class AskResponse(BaseModel):
    id: int
    material_id: int
    question: str
    answer: str
    sources: list[AskSourceResponse]


class AskHistoryItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    material_id: int | None = None
    question: str
    answer: str | None = None
    model_name: str | None = None
    created_at: datetime
