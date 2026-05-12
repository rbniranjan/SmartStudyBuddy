# Smart Study Buddy

## Project Overview
Smart Study Buddy is an assignment-level Generative AI study assistant prototype. The project focuses on a clean local demo workflow instead of production complexity.

Current implemented foundation:
- React + Vite frontend dashboard shell
- FastAPI backend
- MySQL persistence with SQLAlchemy
- PDF/TXT upload, extraction, and chunk storage
- Embeddings + ChromaDB vector indexing and chunk search
- Basic assignment-level login with demo user seeding

## Assignment Context
This project is intentionally built as a polished prototype for presentation and viva/demo use.

Out of scope for the current stages:
- Authentication and user management
- Production security architecture
- Hugging Face answer generation
- Quiz generation logic
- Study plan generation logic

## Project Status
Completed phases:
- Phase 1: skeleton + UI shell
- Phase 2: MySQL + SQLAlchemy
- Phase 3: PDF/TXT upload + extraction + chunks
- Phase 4: embeddings + ChromaDB vector search

Pending phases:
- Phase 5: Ask & Explain using RAG + Hugging Face API
- Phase 6: Quiz generation
- Phase 7: Quiz history/progress
- Phase 8: Study plan
- Phase 9: demo polish

## Local Setup

### 1. Create MySQL database
```sql
CREATE DATABASE smart_study_buddy CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

For local assignment development, dropping and recreating the database is acceptable if the schema changes between phases.

### 2. Backend environment
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
cp .env.example .env
```

Set `DATABASE_URL` in `backend/.env`, for example:
```env
DATABASE_URL=mysql+pymysql://username:password@localhost:3306/smart_study_buddy
```

Current backend environment variables:
```env
APP_NAME=Smart Study Buddy API
APP_ENV=local
FRONTEND_ORIGIN=http://localhost:5173
DATABASE_URL=mysql+pymysql://username:password@localhost:3306/smart_study_buddy
CHROMA_DB_DIR=./data/chroma
EMBEDDING_MODEL_NAME=sentence-transformers/all-MiniLM-L6-v2
SECRET_KEY=change-me
ACCESS_TOKEN_EXPIRE_MINUTES=1440
DEMO_USER_NAME=Demo Student
DEMO_USER_EMAIL=student@example.com
DEMO_USER_PASSWORD=change-me
```

Install dependencies:
```bash
pip install -r requirements.txt
```

Initialize database tables:
```bash
python -m app.init_db
```

Create or update the demo login user:
```bash
python -m app.create_demo_user
```

Run backend:
```bash
uvicorn app.main:app --reload --port 8000
```

Notes:
- `python -m app.init_db` is the supported table initialization command.
- `python -m app.create_demo_user` seeds the assignment demo login user from local `.env`.
- `CHROMA_DB_DIR` stores local vector data.
- The embedding model may download on first vector indexing/search run.
- Phase 4 dependencies currently verify best on Python 3.11. Python 3.13 may fail on `torch`/`sentence-transformers` installation.

### 3. Frontend setup
```bash
cd frontend
npm install
npm run dev
```

Frontend dev server:
- `npm run dev`

## Test Flow
1. Start MySQL and create the database.
2. Start the backend.
3. Start the frontend.
4. Open the My Materials screen.
5. Upload a PDF or TXT file.
6. View the saved material details.
7. Search inside the material to validate vector retrieval.

## Security Note
- API keys and secrets must not be committed.
- Keep `backend/.env` and `frontend/.env` local only.
- Demo login credentials come from local backend `.env` and must not be committed.

## Planning Docs
Project planning markdown files currently remain in the parent assignment workspace rather than inside this repo. They were not moved in this step.
