from datetime import datetime

from pydantic import BaseModel, ConfigDict


class MaterialChunkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    chunk_index: int
    chunk_text_preview: str | None
    chroma_collection: str | None = None
    chroma_document_id: str | None = None
    token_estimate: int
    created_at: datetime


class StudyMaterialResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    file_name: str
    file_type: str
    total_characters: int
    total_chunks: int
    status: str
    created_at: datetime


class MaterialListResponse(BaseModel):
    materials: list[StudyMaterialResponse]


class MaterialDetailResponse(StudyMaterialResponse):
    summary: str
    chunk_count: int
    chunks: list[MaterialChunkResponse]


class MaterialSearchResultResponse(BaseModel):
    document_id: str
    chunk_text: str
    chunk_index: int | None = None
    distance: float | None = None
    metadata: dict
