from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers.ask import router as ask_router
from app.routers.auth import router as auth_router
from app.routers.health import router as health_router
from app.routers.materials import router as materials_router
from app.routers.progress import router as progress_router
from app.routers.quiz import router as quiz_router
from app.routers.study_plan import router as study_plan_router


app = FastAPI(title=settings.app_name)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(auth_router)
app.include_router(materials_router)
app.include_router(ask_router)
app.include_router(quiz_router)
app.include_router(progress_router)
app.include_router(study_plan_router)
