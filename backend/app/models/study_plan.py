from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class StudyPlan(Base):
    __tablename__ = "study_plans"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    material_id: Mapped[int | None] = mapped_column(ForeignKey("study_materials.id"), nullable=True)
    goal: Mapped[str | None] = mapped_column(Text, nullable=True)
    available_time: Mapped[str | None] = mapped_column(String(255), nullable=True)
    plan_title: Mapped[str] = mapped_column(String(255), nullable=False)
    plan_content: Mapped[str] = mapped_column(Text, nullable=False)
    generated_by_model: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    material = relationship("StudyMaterial", back_populates="study_plans")
    user = relationship("User", back_populates="study_plans")
