from __future__ import annotations

import json
import logging
from itertools import cycle

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import select

from app.models import Quiz, QuizAttempt, QuizAttemptAnswer, QuizQuestion, StudyMaterial, User
from app.services.huggingface_service import generate_answer


logger = logging.getLogger(__name__)

DISTRACTOR_OPTIONS = [
    "It focuses on a completely unrelated topic.",
    "It says the concept does not matter in the material.",
    "It claims the process happens without any steps or explanation.",
    "It describes the opposite of the main idea in the notes.",
]


def generate_quiz(
    *,
    db: Session,
    material_id: int,
    difficulty: str,
    total_questions: int,
    current_user: User | None = None,
) -> Quiz:
    material = (
        db.execute(
            select(StudyMaterial)
            .options(selectinload(StudyMaterial.chunks))
            .where(StudyMaterial.id == material_id)
        )
        .scalars()
        .first()
    )

    if material is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Material not found.")

    context_chunks = [chunk.chunk_text_preview or "" for chunk in material.chunks if chunk.chunk_text_preview]

    if not context_chunks:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This material does not have enough extracted content for quiz generation.",
        )

    prompt = _build_quiz_prompt(
        material_title=material.title,
        difficulty=difficulty,
        total_questions=total_questions,
        context_chunks=context_chunks[:6],
    )

    ai_result = generate_answer(prompt)
    fallback_used = ai_result.used_fallback

    try:
        parsed_questions = _parse_quiz_questions(ai_result.answer, total_questions=total_questions)
    except ValueError as exc:
        logger.warning("Quiz generation fell back to local question builder: %s", exc)
        parsed_questions = _build_fallback_questions(
            material_title=material.title,
            context_chunks=context_chunks,
            difficulty=difficulty,
            total_questions=total_questions,
        )
        fallback_used = True

    quiz = Quiz(
        user_id=current_user.id if current_user else None,
        material_id=material.id,
        title=f"{material.title} Quiz",
        difficulty=difficulty,
        question_count=len(parsed_questions),
        generated_by_model=ai_result.model_name if not fallback_used else f"{ai_result.model_name} (fallback)",
    )
    db.add(quiz)
    db.flush()

    for item in parsed_questions:
        db.add(
            QuizQuestion(
                quiz_id=quiz.id,
                question_text=item["question_text"],
                option_a=item["option_a"],
                option_b=item["option_b"],
                option_c=item["option_c"],
                option_d=item["option_d"],
                correct_option=item["correct_option"],
                explanation=item.get("explanation"),
            )
        )

    db.commit()
    db.refresh(quiz)

    return get_quiz(db=db, quiz_id=quiz.id)


def get_quiz(*, db: Session, quiz_id: int) -> Quiz:
    quiz = (
        db.execute(
            select(Quiz)
            .options(selectinload(Quiz.questions))
            .where(Quiz.id == quiz_id)
        )
        .scalars()
        .first()
    )

    if quiz is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found.")

    return quiz


def submit_quiz(
    *,
    db: Session,
    quiz_id: int,
    answers: list[dict[str, str | int]],
    current_user: User | None = None,
) -> dict:
    quiz = (
        db.execute(
            select(Quiz)
            .options(selectinload(Quiz.questions), selectinload(Quiz.material))
            .where(Quiz.id == quiz_id)
        )
        .scalars()
        .first()
    )

    if quiz is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found.")

    if not quiz.questions:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Quiz has no questions.")

    answer_map: dict[int, str] = {}
    for item in answers:
        question_id = int(item["question_id"])
        selected_option = str(item["selected_option"]).strip().upper()
        if selected_option not in {"A", "B", "C", "D"}:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Selected option must be A, B, C, or D.",
            )
        answer_map[question_id] = selected_option

    attempt = QuizAttempt(
        user_id=current_user.id if current_user else None,
        quiz_id=quiz.id,
        total_questions=len(quiz.questions),
    )
    db.add(attempt)
    db.flush()

    score = 0
    results: list[dict] = []

    for question in quiz.questions:
        selected_option = answer_map.get(question.id, "")
        is_correct = selected_option == question.correct_option
        if is_correct:
            score += 1

        db.add(
            QuizAttemptAnswer(
                attempt_id=attempt.id,
                question_id=question.id,
                selected_option=selected_option or "-",
                is_correct=is_correct,
            )
        )

        results.append(
            {
                "question_id": question.id,
                "selected_option": selected_option or "-",
                "correct_option": question.correct_option,
                "is_correct": is_correct,
                "explanation": question.explanation,
            }
        )

    attempt.score = score
    attempt.correct_answers = score
    percentage = _compute_percentage(score, len(quiz.questions))
    db.commit()
    db.refresh(attempt)

    return {
        "attempt_id": attempt.id,
        "quiz_id": quiz.id,
        "score": score,
        "total_questions": len(quiz.questions),
        "percentage": percentage,
        "results": results,
    }


def get_quiz_history(*, db: Session, current_user: User | None = None, limit: int = 20) -> list[dict]:
    statement = (
        select(QuizAttempt)
        .options(
            selectinload(QuizAttempt.quiz).selectinload(Quiz.material),
        )
        .order_by(QuizAttempt.submitted_at.desc())
        .limit(limit)
    )

    if current_user is not None:
        statement = statement.where(QuizAttempt.user_id == current_user.id)

    attempts = list(db.scalars(statement).all())
    return [_serialize_attempt(attempt) for attempt in attempts]


def get_quiz_attempt_detail(*, db: Session, attempt_id: int, current_user: User | None = None) -> dict:
    statement = (
        select(QuizAttempt)
        .options(
            selectinload(QuizAttempt.quiz)
            .selectinload(Quiz.questions),
            selectinload(QuizAttempt.quiz)
            .selectinload(Quiz.material),
            selectinload(QuizAttempt.answers)
            .selectinload(QuizAttemptAnswer.question),
        )
        .where(QuizAttempt.id == attempt_id)
    )

    if current_user is not None:
        statement = statement.where(QuizAttempt.user_id == current_user.id)

    attempt = db.execute(statement).scalars().first()

    if attempt is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz attempt not found.")

    answer_map = {answer.question_id: answer for answer in attempt.answers}
    questions: list[dict] = []

    for question in attempt.quiz.questions:
        answer = answer_map.get(question.id)
        questions.append(
            {
                "question_id": question.id,
                "question_text": question.question_text,
                "option_a": question.option_a,
                "option_b": question.option_b,
                "option_c": question.option_c,
                "option_d": question.option_d,
                "selected_option": answer.selected_option if answer is not None else "-",
                "correct_option": question.correct_option,
                "is_correct": bool(answer.is_correct) if answer is not None else False,
                "explanation": question.explanation,
            }
        )

    return {
        "attempt_id": attempt.id,
        "quiz_id": attempt.quiz_id,
        "material_title": attempt.quiz.material.title if attempt.quiz and attempt.quiz.material else "Unknown Material",
        "difficulty": attempt.quiz.difficulty if attempt.quiz else None,
        "score": attempt.score,
        "total_questions": attempt.total_questions,
        "percentage": _compute_percentage(attempt.score, attempt.total_questions),
        "created_at": attempt.submitted_at or attempt.created_at,
        "questions": questions,
    }


def get_progress_summary(*, db: Session, current_user: User | None = None) -> dict:
    attempts = get_quiz_history(db=db, current_user=current_user, limit=10)

    if not attempts:
        return {
            "total_quizzes_attempted": 0,
            "average_score_percentage": 0.0,
            "best_score_percentage": 0.0,
            "recent_attempts": [],
            "strong_note": "No completed quizzes yet. Generate and submit a quiz to start tracking progress.",
            "weak_note": "No weak areas yet because there are no submitted quiz attempts.",
        }

    percentages = [attempt["percentage"] for attempt in attempts]
    average_score = round(sum(percentages) / len(percentages), 2)
    best_score = round(max(percentages), 2)

    low_attempts = [attempt for attempt in attempts if attempt["percentage"] < 60]
    high_attempts = [attempt for attempt in attempts if attempt["percentage"] >= 80]

    strong_note = (
        f"Strong recent performance on {high_attempts[0]['material_title']}."
        if high_attempts
        else "Strong areas will appear after scoring well on a few quizzes."
    )
    weak_note = (
        f"Review {low_attempts[0]['material_title']} again because the latest score was below 60%."
        if low_attempts
        else "No clear weak area right now. Keep practicing to confirm consistency."
    )

    return {
        "total_quizzes_attempted": len(attempts),
        "average_score_percentage": average_score,
        "best_score_percentage": best_score,
        "recent_attempts": attempts,
        "strong_note": strong_note,
        "weak_note": weak_note,
    }


def _build_quiz_prompt(
    *,
    material_title: str,
    difficulty: str,
    total_questions: int,
    context_chunks: list[str],
) -> str:
    context_text = "\n\n".join(
        f"Chunk {index + 1}:\n{chunk}" for index, chunk in enumerate(context_chunks)
    )

    return f"""
You are Smart Study Buddy, a helpful tutor who creates MCQ quizzes from study notes.

Return strict JSON only. Do not include markdown fences, extra text, or explanation outside JSON.

Generate exactly {total_questions} multiple-choice questions at {difficulty} difficulty from the provided material.
Each object must use this shape:
[
  {{
    "question_text": "...",
    "option_a": "...",
    "option_b": "...",
    "option_c": "...",
    "option_d": "...",
    "correct_option": "A",
    "explanation": "..."
  }}
]

Rules:
- Keep questions grounded in the material context.
- Make the options clear and student friendly.
- Use only A, B, C, or D for correct_option.
- explanation should briefly explain why the answer is correct.

Material Title:
{material_title}

Material Context:
{context_text}
""".strip()


def _parse_quiz_questions(raw_text: str, *, total_questions: int) -> list[dict[str, str]]:
    cleaned = raw_text.strip()

    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`")
        if cleaned.lower().startswith("json"):
            cleaned = cleaned[4:]
        cleaned = cleaned.strip()

    data = json.loads(cleaned)

    if not isinstance(data, list) or not data:
        raise ValueError("Quiz response was not a non-empty JSON list.")

    parsed_items: list[dict[str, str]] = []

    for item in data[:total_questions]:
        if not isinstance(item, dict):
            raise ValueError("Quiz response contained a non-object question entry.")

        normalized = {
            "question_text": str(item.get("question_text", "")).strip(),
            "option_a": str(item.get("option_a", "")).strip(),
            "option_b": str(item.get("option_b", "")).strip(),
            "option_c": str(item.get("option_c", "")).strip(),
            "option_d": str(item.get("option_d", "")).strip(),
            "correct_option": str(item.get("correct_option", "")).strip().upper(),
            "explanation": str(item.get("explanation", "")).strip(),
        }

        if (
            not normalized["question_text"]
            or not normalized["option_a"]
            or not normalized["option_b"]
            or not normalized["option_c"]
            or not normalized["option_d"]
            or normalized["correct_option"] not in {"A", "B", "C", "D"}
        ):
            raise ValueError("Quiz response contained missing required MCQ fields.")

        parsed_items.append(normalized)

    if not parsed_items:
        raise ValueError("Quiz response did not produce any usable questions.")

    return parsed_items


def _build_fallback_questions(
    *,
    material_title: str,
    context_chunks: list[str],
    difficulty: str,
    total_questions: int,
) -> list[dict[str, str]]:
    prompts = list(_extract_source_sentences(context_chunks))

    if not prompts:
        prompts = [material_title]

    distractors = cycle(DISTRACTOR_OPTIONS)
    questions: list[dict[str, str]] = []

    for index in range(total_questions):
        source_text = prompts[index % len(prompts)]
        correct_text = _clip_option(source_text)
        question_label = source_text[:120].rstrip(".")
        questions.append(
            {
                "question_text": f"Which option best matches this {difficulty} concept from {material_title}: {question_label}?",
                "option_a": correct_text,
                "option_b": _clip_option(next(distractors)),
                "option_c": _clip_option(next(distractors)),
                "option_d": _clip_option(next(distractors)),
                "correct_option": "A",
                "explanation": f"Option A matches the material statement about: {correct_text}",
            }
        )

    return questions


def _extract_source_sentences(context_chunks: list[str]) -> list[str]:
    sentences: list[str] = []

    for chunk in context_chunks:
        for part in chunk.replace("\n", " ").split("."):
            sentence = " ".join(part.split()).strip()
            if len(sentence) >= 35:
                sentences.append(sentence + ".")

    return sentences[:10]


def _clip_option(text: str, limit: int = 220) -> str:
    compact = " ".join(text.split()).strip()
    return compact[:limit].rstrip()


def _compute_percentage(score: int, total_questions: int) -> float:
    if total_questions <= 0:
        return 0.0
    return round((score / total_questions) * 100, 2)


def _serialize_attempt(attempt: QuizAttempt) -> dict:
    material_title = attempt.quiz.material.title if attempt.quiz and attempt.quiz.material else "Unknown Material"
    difficulty = attempt.quiz.difficulty if attempt.quiz else None
    return {
        "attempt_id": attempt.id,
        "quiz_id": attempt.quiz_id,
        "material_title": material_title,
        "difficulty": difficulty,
        "score": attempt.score,
        "total_questions": attempt.total_questions,
        "percentage": _compute_percentage(attempt.score, attempt.total_questions),
        "created_at": attempt.submitted_at,
    }
