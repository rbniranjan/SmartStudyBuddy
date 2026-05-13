from __future__ import annotations

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import StudyMaterial, StudyPlan, User
from app.services.huggingface_service import generate_answer
from app.services.quiz_service import get_progress_summary


def generate_study_plan(
    *,
    db: Session,
    material_id: int,
    goal: str,
    available_time: str,
    current_user: User | None = None,
) -> StudyPlan:
    cleaned_goal = goal.strip()
    cleaned_time = available_time.strip()

    if not cleaned_goal:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Study goal is required.")

    if not cleaned_time:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Available time is required.")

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
    progress_summary = get_progress_summary(db=db, current_user=current_user)

    prompt = _build_study_plan_prompt(
        material_title=material.title,
        goal=cleaned_goal,
        available_time=cleaned_time,
        context_chunks=context_chunks[:6],
        progress_summary=progress_summary,
    )

    ai_result = generate_answer(prompt)

    if ai_result.used_fallback or not ai_result.answer.strip():
        plan_text = _build_fallback_plan(
            material_title=material.title,
            goal=cleaned_goal,
            available_time=cleaned_time,
            progress_summary=progress_summary,
            context_chunks=context_chunks,
        )
        generated_by_model = f"{ai_result.model_name} (fallback)"
    else:
        plan_text = ai_result.answer.strip()
        generated_by_model = ai_result.model_name

    study_plan = StudyPlan(
        user_id=current_user.id if current_user else None,
        material_id=material.id,
        goal=cleaned_goal,
        available_time=cleaned_time,
        plan_title=f"{material.title} Study Plan",
        plan_content=plan_text,
        generated_by_model=generated_by_model,
    )
    db.add(study_plan)
    db.commit()
    db.refresh(study_plan)

    return get_latest_study_plan(db=db, current_user=current_user)


def get_latest_study_plan(*, db: Session, current_user: User | None = None) -> StudyPlan:
    statement = (
        select(StudyPlan)
        .options(selectinload(StudyPlan.material))
        .order_by(StudyPlan.created_at.desc())
    )

    if current_user is not None:
        statement = statement.where(StudyPlan.user_id == current_user.id)

    plan = db.execute(statement).scalars().first()

    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No study plan found yet.")

    return plan


def serialize_study_plan(plan: StudyPlan) -> dict:
    return {
        "id": plan.id,
        "material_id": plan.material_id,
        "material_title": plan.material.title if plan.material else "Unknown Material",
        "goal": plan.goal or "",
        "available_time": plan.available_time or "",
        "plan_text": plan.plan_content,
        "created_at": plan.created_at,
    }


def _build_study_plan_prompt(
    *,
    material_title: str,
    goal: str,
    available_time: str,
    context_chunks: list[str],
    progress_summary: dict,
) -> str:
    context_text = "\n\n".join(
        f"Chunk {index + 1}:\n{chunk}" for index, chunk in enumerate(context_chunks)
    ) or "No detailed material context was available."

    recent_attempts = progress_summary.get("recent_attempts", [])
    if recent_attempts:
        attempt_summary = "\n".join(
            f"- {attempt['material_title']}: {attempt['percentage']}% at {attempt['difficulty'] or 'n/a'} difficulty"
            for attempt in recent_attempts[:3]
        )
    else:
        attempt_summary = "No quiz attempts yet."

    return f"""
You are Smart Study Buddy, a helpful study tutor.

Create a practical 5 to 7 day study plan using simple student-friendly language.
Keep it assignment-level, realistic, and easy to follow.
Include:
- a short overview
- daily plan items
- focus topics
- one revision tip

Student Goal:
{goal}

Available Time:
{available_time}

Material Title:
{material_title}

Quiz Performance Summary:
- Total quizzes attempted: {progress_summary.get('total_quizzes_attempted', 0)}
- Average score: {progress_summary.get('average_score_percentage', 0)}%
- Best score: {progress_summary.get('best_score_percentage', 0)}%
- Strong note: {progress_summary.get('strong_note', '')}
- Weak note: {progress_summary.get('weak_note', '')}
- Recent attempts:
{attempt_summary}

Material Context:
{context_text}
""".strip()


def _build_fallback_plan(
    *,
    material_title: str,
    goal: str,
    available_time: str,
    progress_summary: dict,
    context_chunks: list[str],
) -> str:
    focus_topics = _extract_focus_topics(context_chunks)
    recent_note = progress_summary.get("weak_note") or "Review your weaker areas after each quiz attempt."
    topics_text = ", ".join(focus_topics) if focus_topics else material_title

    return (
        f"Study Goal\n{goal}\n\n"
        f"Time Available\n{available_time}\n\n"
        f"AI Recommended Plan\n"
        f"Day 1: Review the main ideas from {material_title} and highlight key concepts.\n"
        f"Day 2: Focus on these topics: {topics_text}.\n"
        f"Day 3: Create short notes or flashcards for the hardest concepts.\n"
        f"Day 4: Re-read the material and explain the concepts in your own words.\n"
        f"Day 5: Attempt a quiz and check which questions were difficult.\n"
        f"Day 6: Revisit weak areas. {recent_note}\n"
        f"Day 7: Quick revision of all topics and one final self-test.\n\n"
        f"Focus Topics\n{topics_text}\n\n"
        f"Revision Tip\nKeep each study session short and focused, then end by summarizing what you learned."
    )


def _extract_focus_topics(context_chunks: list[str]) -> list[str]:
    topics: list[str] = []

    for chunk in context_chunks[:4]:
        cleaned = " ".join(chunk.split()).strip()
        if not cleaned:
            continue
        topics.append(cleaned[:80].rstrip(" ,.;:"))

    return topics[:4]
