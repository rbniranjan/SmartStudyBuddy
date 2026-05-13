from __future__ import annotations

from io import BytesIO
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status
from pypdf import PdfReader
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import StudyMaterial
from app.models.material_chunk import MaterialChunk


CHUNK_SIZE = 1000
CHUNK_OVERLAP = 150
SUMMARY_LIMIT = 1000
UPLOADS_DIR = Path(__file__).resolve().parents[2] / "data" / "materials"
ALLOWED_EXTENSIONS = {".pdf", ".txt"}


def upload_material(db: Session, file: UploadFile, title: str | None = None) -> StudyMaterial:
    extension = _validate_file_type(file.filename)
    file_bytes = file.file.read()

    if not file_bytes:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")

    safe_name = f"{uuid4().hex}{extension}"
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    stored_path = UPLOADS_DIR / safe_name
    stored_path.write_bytes(file_bytes)

    material = StudyMaterial(
        title=_resolve_title(title, file.filename),
        file_name=file.filename or safe_name,
        file_type=extension.lstrip("."),
        source_path=str(stored_path),
        status="uploaded",
    )
    db.add(material)
    db.flush()

    try:
        extracted_text = _extract_text(file_bytes=file_bytes, extension=extension)
        chunks = _chunk_text(extracted_text)

        if not chunks:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No readable text was found in the uploaded file.",
            )

        material.total_characters = len(extracted_text)
        material.total_chunks = len(chunks)

        chunk_rows: list[tuple[MaterialChunk, str]] = []

        for index, chunk in enumerate(chunks):
            chunk_row = MaterialChunk(
                material=material,
                chunk_index=index,
                chunk_text_preview=chunk[:300],
                token_estimate=_estimate_tokens(chunk),
            )
            db.add(chunk_row)
            chunk_rows.append((chunk_row, chunk))

        db.flush()

        try:
            from app.services.vector_service import add_material_chunks

            vector_payload = [
                {
                    "chunk_id": chunk_row.id,
                    "chunk_index": chunk_row.chunk_index,
                    "text": chunk_text,
                }
                for chunk_row, chunk_text in chunk_rows
            ]
            vector_records = add_material_chunks(
                material_id=material.id,
                title=material.title,
                chunks=vector_payload,
            )
            vector_record_map = {int(record["chunk_id"]): record for record in vector_records}

            for chunk_row, _chunk_content in chunk_rows:
                vector_record = vector_record_map.get(chunk_row.id)
                if vector_record:
                    chunk_row.chroma_collection = vector_record["collection_name"]
                    chunk_row.chroma_document_id = vector_record["document_id"]

            material.status = "processed"
        except Exception:
            material.status = "vector_failed"

        db.commit()
        db.refresh(material)
        return material
    except HTTPException:
        material.status = "failed"
        material.total_characters = 0
        material.total_chunks = 0
        db.commit()
        _cleanup_file(stored_path)
        raise
    except Exception as exc:
        material.status = "failed"
        material.total_characters = 0
        material.total_chunks = 0
        db.commit()
        _cleanup_file(stored_path)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process uploaded file: {exc}",
        ) from exc


def list_materials(db: Session) -> list[StudyMaterial]:
    statement = select(StudyMaterial).order_by(StudyMaterial.created_at.desc())
    return list(db.scalars(statement).all())


def get_material_detail(db: Session, material_id: int) -> tuple[StudyMaterial, str]:
    statement = (
        select(StudyMaterial)
        .options(selectinload(StudyMaterial.chunks))
        .where(StudyMaterial.id == material_id)
    )
    material = db.scalars(statement).first()

    if material is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Material not found.")

    summary = _build_summary(material)
    return material, summary


def delete_material(db: Session, material_id: int) -> None:
    material = db.get(StudyMaterial, material_id)

    if material is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Material not found.")

    source_path = material.source_path

    try:
        from app.services.vector_service import delete_material_vectors

        delete_material_vectors(material_id)
    except Exception:
        pass

    db.delete(material)
    db.commit()

    if source_path:
        _cleanup_file(Path(source_path))


def search_material(db: Session, material_id: int, query: str, top_k: int = 4) -> list[dict]:
    material = db.get(StudyMaterial, material_id)

    if material is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Material not found.")

    if not query.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Search query is required.")

    try:
        from app.services.vector_service import search_material_chunks

        return search_material_chunks(query=query.strip(), material_id=material_id, top_k=top_k)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Vector search failed: {exc}",
        ) from exc


def _validate_file_type(file_name: str | None) -> str:
    if not file_name:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File name is missing.")

    extension = Path(file_name).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF and TXT files are supported.",
        )

    return extension


def _extract_text(*, file_bytes: bytes, extension: str) -> str:
    if extension == ".txt":
        return file_bytes.decode("utf-8", errors="ignore").strip()

    if extension == ".pdf":
        reader = PdfReader(BytesIO(file_bytes))
        text_parts = [(page.extract_text() or "").strip() for page in reader.pages]
        return "\n".join(part for part in text_parts if part).strip()

    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported file type.")


def _chunk_text(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> list[str]:
    cleaned_text = " ".join(text.split())

    if not cleaned_text:
        return []

    chunks: list[str] = []
    start = 0

    while start < len(cleaned_text):
        end = start + chunk_size
        chunks.append(cleaned_text[start:end])
        if end >= len(cleaned_text):
            break
        start = max(end - overlap, start + 1)

    return chunks


def _build_summary(material: StudyMaterial) -> str:
    source_text = ""

    if material.source_path:
        file_path = Path(material.source_path)
        if file_path.exists():
            extension = file_path.suffix.lower()
            file_bytes = file_path.read_bytes()
            try:
                source_text = _extract_text(file_bytes=file_bytes, extension=extension)
            except HTTPException:
                source_text = ""

    if not source_text and material.chunks:
        source_text = " ".join(chunk.chunk_text_preview or "" for chunk in material.chunks)

    summary = " ".join(source_text.split())[:SUMMARY_LIMIT].strip()
    return summary or "Summary unavailable for this material."


def _resolve_title(title: str | None, file_name: str | None) -> str:
    if title and title.strip():
        return title.strip()

    fallback_name = file_name or "Untitled Material"
    return Path(fallback_name).stem.replace("_", " ").replace("-", " ").strip().title()


def _estimate_tokens(text: str) -> int:
    return max(1, len(text.split()))


def _cleanup_file(file_path: Path) -> None:
    if file_path.exists():
        file_path.unlink()
