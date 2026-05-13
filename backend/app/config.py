import os
from pathlib import Path
from dataclasses import dataclass

from dotenv import load_dotenv


load_dotenv()


@dataclass
class Settings:
    app_name: str = os.getenv("APP_NAME", "Smart Study Buddy API")
    app_env: str = os.getenv("APP_ENV", "local")
    frontend_origin: str = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
    database_url: str = os.getenv(
        "DATABASE_URL",
        "mysql+pymysql://username:password@localhost:3306/smart_study_buddy",
    )
    chroma_db_dir: str = os.getenv("CHROMA_DB_DIR", "./data/chroma")
    embedding_model_name: str = os.getenv(
        "EMBEDDING_MODEL_NAME",
        "sentence-transformers/all-MiniLM-L6-v2",
    )
    secret_key: str = os.getenv("SECRET_KEY", "change-me")
    access_token_expire_minutes: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
    demo_user_name: str = os.getenv("DEMO_USER_NAME", "Demo Student")
    demo_user_email: str = os.getenv("DEMO_USER_EMAIL", "student@example.com")
    demo_user_password: str = os.getenv("DEMO_USER_PASSWORD", "change-me")
    huggingface_api_key: str = os.getenv("HUGGINGFACE_API_KEY", "")
    huggingface_api_base_url: str = os.getenv(
        "HUGGINGFACE_API_BASE_URL",
        "https://router.huggingface.co/v1",
    )
    huggingface_model_id: str = os.getenv(
        "HUGGINGFACE_MODEL_ID",
        "meta-llama/Llama-3.1-8B-Instruct:novita",
    )

    def __post_init__(self) -> None:
        chroma_path = Path(self.chroma_db_dir)
        if not chroma_path.is_absolute():
            backend_root = Path(__file__).resolve().parents[1]
            chroma_path = backend_root / chroma_path
        self.chroma_db_dir = str(chroma_path)


settings = Settings()
