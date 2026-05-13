from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.study_plan import StudyPlanGenerateRequest, StudyPlanResponse
from app.services.auth_service import get_current_user
from app.services.study_plan_service import generate_study_plan, get_latest_study_plan, serialize_study_plan


router = APIRouter(prefix="/study-plan", tags=["study-plan"])


@router.post("/generate", response_model=StudyPlanResponse)
def generate_study_plan_endpoint(
    payload: StudyPlanGenerateRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
) -> StudyPlanResponse:
    study_plan = generate_study_plan(
        db=db,
        material_id=payload.material_id,
        goal=payload.goal,
        available_time=payload.available_time,
        current_user=current_user,
    )
    return StudyPlanResponse.model_validate(serialize_study_plan(study_plan))


@router.get("/latest", response_model=StudyPlanResponse)
def get_latest_study_plan_endpoint(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
) -> StudyPlanResponse:
    study_plan = get_latest_study_plan(db=db, current_user=current_user)
    return StudyPlanResponse.model_validate(serialize_study_plan(study_plan))
