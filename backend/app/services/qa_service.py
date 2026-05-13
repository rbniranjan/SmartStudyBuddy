from __future__ import annotations

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import AskHistory, StudyMaterial, User
from app.services.huggingface_service import generate_answer
from app.services.vector_service import search_material_chunks


def ask_question(
    *,
    db: Session,
    material_id: int,
    question: str,
    current_user: User | None = None,
) -> tuple[AskHistory, list[dict]]:
    cleaned_question = question.strip()

    if not cleaned_question:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Question is required.")

    material = db.get(StudyMaterial, material_id)

    if material is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Material not found.")

    try:
        vector_matches = search_material_chunks(query=cleaned_question, material_id=material_id, top_k=4)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve relevant study chunks: {exc}",
        ) from exc
    source_items = _build_sources(vector_matches)
    prompt = _build_prompt(material_title=material.title, question=cleaned_question, source_items=source_items)
    ai_result = generate_answer(prompt)

    ask_entry = AskHistory(
        user_id=current_user.id if current_user else None,
        material_id=material.id,
        question=cleaned_question,
        answer=ai_result.answer,
        retrieved_chunk_ids=[str(source["chunk_id"]) for source in source_items if source.get("chunk_id") is not None],
        model_name=ai_result.model_name,
    )
    db.add(ask_entry)
    db.commit()
    db.refresh(ask_entry)

    return ask_entry, source_items


def get_recent_ask_history(*, db: Session, current_user: User | None = None, limit: int = 10) -> list[AskHistory]:
    statement = select(AskHistory).order_by(AskHistory.created_at.desc()).limit(limit)

    if current_user is not None:
        statement = statement.where(AskHistory.user_id == current_user.id)

    return list(db.scalars(statement).all())


def _build_sources(vector_matches: list[dict]) -> list[dict]:
    sources: list[dict] = []

    for match in vector_matches:
        metadata = match.get("metadata") or {}
        chunk_text = str(match.get("chunk_text") or "").strip()
        preview = chunk_text[:320].strip()
        sources.append(
            {
                "chunk_id": metadata.get("chunk_id"),
                "chunk_index": metadata.get("chunk_index"),
                "text_preview": preview,
                "distance": match.get("distance"),
                "metadata": metadata,
            }
        )

    return sources


def _build_prompt(*, material_title: str, question: str, source_items: list[dict]) -> str:
    if source_items:
        context_blocks = []
        for source in source_items:
            context_blocks.append(
                f"Chunk {source.get('chunk_index', '?')}:\n{source.get('text_preview', '')}"
            )
        context_text = "\n\n".join(context_blocks)
    else:
        context_text = "No matching study context was retrieved."

    return f"""
You are Smart Study Buddy, a helpful study tutor.

Instructions:
- Answer using simple, student-friendly language.
- Use the provided study material context first.
- If the context is not enough, say that clearly.
- Do not invent unsupported facts from outside the material unless absolutely necessary.
- Keep the answer focused and easy to understand.

Material Title:
{material_title}

Student Question:
{question}

Retrieved Study Context:
{context_text}
""".strip()
