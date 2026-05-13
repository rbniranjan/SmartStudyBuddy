from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.quiz import ProgressResponse
from app.services.auth_service import get_current_user
from app.services.quiz_service import get_progress_summary


router = APIRouter(prefix="/progress", tags=["progress"])


@router.get("", response_model=ProgressResponse)
def get_progress_endpoint(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
) -> ProgressResponse:
    summary = get_progress_summary(db=db, current_user=current_user)
    return ProgressResponse.model_validate(summary)
