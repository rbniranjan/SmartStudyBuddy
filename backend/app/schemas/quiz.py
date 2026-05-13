from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class QuizGenerateRequest(BaseModel):
    material_id: int
    difficulty: Literal["easy", "medium", "hard"]
    total_questions: int = Field(ge=1, le=10)


class QuizQuestionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    question_text: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    correct_option: str
    explanation: str | None = None


class QuizResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    material_id: int
    title: str
    difficulty: str | None = None
    question_count: int
    generated_by_model: str | None = None
    created_at: datetime
    questions: list[QuizQuestionResponse]


class QuizAnswerItemRequest(BaseModel):
    question_id: int
    selected_option: str


class QuizSubmitRequest(BaseModel):
    quiz_id: int
    answers: list[QuizAnswerItemRequest]


class QuizQuestionResultResponse(BaseModel):
    question_id: int
    selected_option: str
    correct_option: str
    is_correct: bool
    explanation: str | None = None


class QuizSubmitResponse(BaseModel):
    attempt_id: int
    quiz_id: int
    score: int
    total_questions: int
    percentage: float
    results: list[QuizQuestionResultResponse]


class QuizAttemptResponse(BaseModel):
    attempt_id: int
    quiz_id: int
    material_title: str
    difficulty: str | None = None
    score: int
    total_questions: int
    percentage: float
    created_at: datetime


class QuizHistoryResponse(BaseModel):
    attempts: list[QuizAttemptResponse]


class QuizAttemptQuestionDetailResponse(BaseModel):
    question_id: int
    question_text: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    selected_option: str
    correct_option: str
    is_correct: bool
    explanation: str | None = None


class QuizAttemptDetailResponse(BaseModel):
    attempt_id: int
    quiz_id: int
    material_title: str
    difficulty: str | None = None
    score: int
    total_questions: int
    percentage: float
    created_at: datetime
    questions: list[QuizAttemptQuestionDetailResponse]


class ProgressResponse(BaseModel):
    total_quizzes_attempted: int
    average_score_percentage: float
    best_score_percentage: float
    recent_attempts: list[QuizAttemptResponse]
    strong_note: str
    weak_note: str
