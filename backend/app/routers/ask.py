from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.ask import AskHistoryItemResponse, AskRequest, AskResponse, AskSourceResponse
from app.services.auth_service import get_current_user
from app.services.qa_service import ask_question, get_recent_ask_history


router = APIRouter(prefix="/ask", tags=["ask"])


@router.post("", response_model=AskResponse)
def ask_question_endpoint(
    payload: AskRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
) -> AskResponse:
    ask_entry, sources = ask_question(
        db=db,
        material_id=payload.material_id,
        question=payload.question,
        current_user=current_user,
    )
    return AskResponse(
        id=ask_entry.id,
        material_id=ask_entry.material_id or payload.material_id,
        question=ask_entry.question,
        answer=ask_entry.answer or "",
        sources=[AskSourceResponse.model_validate(source) for source in sources],
    )


@router.get("/history", response_model=list[AskHistoryItemResponse])
def ask_history_endpoint(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
) -> list[AskHistoryItemResponse]:
    history = get_recent_ask_history(db=db, current_user=current_user)
    return [AskHistoryItemResponse.model_validate(item) for item in history]
