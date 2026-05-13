from sqlalchemy import inspect, text

from app.database import Base, engine
from app.models import (
    AskHistory,
    MaterialChunk,
    Quiz,
    QuizAttempt,
    QuizAttemptAnswer,
    QuizQuestion,
    StudyMaterial,
    StudyPlan,
    User,
)


SCHEMA_PATCHES = {
    "study_materials": {
        "user_id": "INTEGER NULL",
    },
    "ask_history": {
        "user_id": "INTEGER NULL",
    },
    "quizzes": {
        "user_id": "INTEGER NULL",
    },
    "quiz_attempts": {
        "user_id": "INTEGER NULL",
    },
    "study_plans": {
        "user_id": "INTEGER NULL",
        "goal": "TEXT NULL",
        "available_time": "VARCHAR(255) NULL",
    },
    "material_chunks": {
        "chroma_collection": "VARCHAR(255) NULL",
        "chroma_document_id": "VARCHAR(255) NULL",
    },
}

FOREIGN_KEY_PATCHES = [
    ("study_materials", "user_id", "users", "id", "fk_study_materials_user_id"),
    ("ask_history", "user_id", "users", "id", "fk_ask_history_user_id"),
    ("quizzes", "user_id", "users", "id", "fk_quizzes_user_id"),
    ("quiz_attempts", "user_id", "users", "id", "fk_quiz_attempts_user_id"),
    ("study_plans", "user_id", "users", "id", "fk_study_plans_user_id"),
]


def init_db() -> None:
    Base.metadata.create_all(bind=engine)
    ensure_schema_compatibility()
    print("Smart Study Buddy database tables created successfully.")


def ensure_schema_compatibility() -> None:
    with engine.begin() as connection:
        inspector = inspect(connection)

        for table_name, columns in SCHEMA_PATCHES.items():
            existing_columns = {column["name"] for column in inspector.get_columns(table_name)}

            for column_name, definition in columns.items():
                if column_name not in existing_columns:
                    connection.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {column_name} {definition}"))

        inspector = inspect(connection)

        for table_name, column_name, ref_table, ref_column, constraint_name in FOREIGN_KEY_PATCHES:
            foreign_keys = inspector.get_foreign_keys(table_name)
            has_foreign_key = any(
                fk.get("referred_table") == ref_table and column_name in (fk.get("constrained_columns") or [])
                for fk in foreign_keys
            )

            if not has_foreign_key:
                connection.execute(
                    text(
                        "ALTER TABLE "
                        f"{table_name} ADD CONSTRAINT {constraint_name} "
                        f"FOREIGN KEY ({column_name}) REFERENCES {ref_table}({ref_column})"
                    )
                )


if __name__ == "__main__":
    init_db()
