from sqlalchemy.orm import Session

from app.config import settings
from app.database import SessionLocal
from app.init_db import init_db
from app.models.user import User
from app.services.auth_service import hash_password


def create_demo_user() -> None:
    init_db()

    with SessionLocal() as db:
        _create_or_update_demo_user(db)


def _create_or_update_demo_user(db: Session) -> None:
    user = db.query(User).filter(User.email == settings.demo_user_email).first()
    password_hash = hash_password(settings.demo_user_password)

    if user is None:
        user = User(
            name=settings.demo_user_name,
            email=settings.demo_user_email,
            password_hash=password_hash,
            is_active=True,
        )
        db.add(user)
        action = "created"
    else:
        user.name = settings.demo_user_name
        user.password_hash = password_hash
        user.is_active = True
        action = "updated"

    db.commit()
    db.refresh(user)
    print(f"Demo user {action}: id={user.id} email={user.email}")


if __name__ == "__main__":
    create_demo_user()
