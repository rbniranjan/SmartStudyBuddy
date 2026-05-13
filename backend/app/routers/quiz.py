from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.quiz import (
    QuizAttemptDetailResponse,
    QuizGenerateRequest,
    QuizHistoryResponse,
    QuizResponse,
    QuizSubmitRequest,
    QuizSubmitResponse,
)
from app.services.auth_service import get_current_user
from app.services.quiz_service import (
    generate_quiz,
    get_quiz,
    get_quiz_attempt_detail,
    get_quiz_history,
    submit_quiz,
)


router = APIRouter(prefix="/quiz", tags=["quiz"])


@router.post("/generate", response_model=QuizResponse)
def generate_quiz_endpoint(
    payload: QuizGenerateRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
) -> QuizResponse:
    quiz = generate_quiz(
        db=db,
        material_id=payload.material_id,
        difficulty=payload.difficulty,
        total_questions=payload.total_questions,
        current_user=current_user,
    )
    return QuizResponse.model_validate(quiz)


@router.post("/submit", response_model=QuizSubmitResponse)
def submit_quiz_endpoint(
    payload: QuizSubmitRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
) -> QuizSubmitResponse:
    result = submit_quiz(
        db=db,
        quiz_id=payload.quiz_id,
        answers=[item.model_dump() for item in payload.answers],
        current_user=current_user,
    )
    return QuizSubmitResponse.model_validate(result)


@router.get("/history", response_model=QuizHistoryResponse)
def quiz_history_endpoint(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
) -> QuizHistoryResponse:
    attempts = get_quiz_history(db=db, current_user=current_user)
    return QuizHistoryResponse(attempts=attempts)


@router.get("/attempts/{attempt_id}", response_model=QuizAttemptDetailResponse)
def quiz_attempt_detail_endpoint(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
) -> QuizAttemptDetailResponse:
    attempt = get_quiz_attempt_detail(db=db, attempt_id=attempt_id, current_user=current_user)
    return QuizAttemptDetailResponse.model_validate(attempt)


@router.get("/{quiz_id}", response_model=QuizResponse)
def get_quiz_endpoint(
    quiz_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
) -> QuizResponse:
    quiz = get_quiz(db=db, quiz_id=quiz_id)
    return QuizResponse.model_validate(quiz)
