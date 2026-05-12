from fastapi import APIRouter
from sqlalchemy import text

from app.config import settings
from app.database import SessionLocal


router = APIRouter(tags=["health"])


@router.get("/health")
def get_health() -> dict[str, str | None]:
    db_status = "not_checked"

    try:
        with SessionLocal() as session:
            session.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception:
        db_status = "unavailable"

    return {
        "app_name": settings.app_name,
        "status": "ok",
        "environment": settings.app_env,
        "db_status": db_status,
    }
