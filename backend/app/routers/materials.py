from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.material import (
    MaterialDetailResponse,
    MaterialSearchResultResponse,
    StudyMaterialResponse,
)
from app.services.material_service import (
    delete_material,
    get_material_detail,
    list_materials,
    search_material,
    upload_material,
)


router = APIRouter(prefix="/materials", tags=["materials"])


@router.post("/upload", response_model=StudyMaterialResponse, status_code=status.HTTP_201_CREATED)
def upload_material_endpoint(
    file: UploadFile = File(...),
    title: str | None = Form(default=None),
    db: Session = Depends(get_db),
) -> StudyMaterialResponse:
    material = upload_material(db=db, file=file, title=title)
    return StudyMaterialResponse.model_validate(material)


@router.get("", response_model=list[StudyMaterialResponse])
def list_materials_endpoint(db: Session = Depends(get_db)) -> list[StudyMaterialResponse]:
    materials = list_materials(db=db)
    return [StudyMaterialResponse.model_validate(material) for material in materials]


@router.get("/{material_id}", response_model=MaterialDetailResponse)
def get_material_detail_endpoint(material_id: int, db: Session = Depends(get_db)) -> MaterialDetailResponse:
    material, summary = get_material_detail(db=db, material_id=material_id)
    payload = {
        **StudyMaterialResponse.model_validate(material).model_dump(),
        "summary": summary,
        "chunk_count": len(material.chunks),
        "chunks": material.chunks,
    }
    return MaterialDetailResponse.model_validate(payload)


@router.get("/{material_id}/search", response_model=list[MaterialSearchResultResponse])
def search_material_endpoint(
    material_id: int,
    q: str = Query(..., min_length=1),
    top_k: int = Query(default=4, ge=1, le=10),
    db: Session = Depends(get_db),
) -> list[MaterialSearchResultResponse]:
    matches = search_material(db=db, material_id=material_id, query=q, top_k=top_k)
    return [MaterialSearchResultResponse.model_validate(match) for match in matches]


@router.delete("/{material_id}")
def delete_material_endpoint(material_id: int, db: Session = Depends(get_db)) -> dict[str, str]:
    delete_material(db=db, material_id=material_id)
    return {"message": "Material deleted successfully"}
