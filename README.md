# Smart Study Buddy

Smart Study Buddy is an assignment-level Generative AI learning assistant built for local demo and presentation use. It helps a student upload study material, ask grounded questions, generate quizzes, track quiz history, review basic progress, and generate a simple study plan.

This is a polished prototype, not a production system.

## Final Features
- Demo login with a seeded user from backend environment variables
- PDF and TXT study material upload
- Text extraction and chunk storage
- MySQL persistence with SQLAlchemy
- ChromaDB vector storage for uploaded chunks
- Ask & Explain using retrieved material context and Hugging Face Router API
- Quiz generation from uploaded material
- Quiz submission, saved attempts, and quiz history
- Basic progress summary
- AI-assisted study plan generation

## Assignment Scope Note
The project is intentionally kept simple and presentation-friendly.

Not included:
- Signup, roles, and enterprise auth flows
- LMS integration
- Production security architecture
- Advanced analytics
- Production deployment hardening

## Tech Stack
- Frontend: React + Vite
- Backend: FastAPI
- Database: MySQL
- ORM: SQLAlchemy
- Vector DB: ChromaDB
- Embeddings: Sentence Transformers (`all-MiniLM-L6-v2`)
- AI Model Access: Hugging Face Router API

## Project Status
Completed phases:
- Phase 1: project skeleton and UI shell
- Phase 2: MySQL and SQLAlchemy foundation
- Phase 3: PDF/TXT upload, extraction, and chunk persistence
- Phase 4: embeddings and ChromaDB vector search
- Phase 4.5: assignment-level login
- Phase 5: Ask & Explain with RAG and Hugging Face
- Phase 6: quiz generation
- Phase 7: quiz submission, history, and progress
- Phase 8: study plan generation
- Phase 9: final UI polish and demo readiness

## Folder Overview
```text
smart-study-buddy/
  backend/
  frontend/
  scripts/
  README.md
```

## Local Setup

### 1. Create the MySQL database
```sql
CREATE DATABASE smart_study_buddy CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

For local assignment work, dropping and recreating the database is acceptable if the schema changes during development.

### 2. Backend setup
```bash
cd backend
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Update `backend/.env` with your local values.

Important environment variables:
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
HUGGINGFACE_API_KEY=your-api-key-here
HUGGINGFACE_API_BASE_URL=https://router.huggingface.co/v1
HUGGINGFACE_MODEL_ID=meta-llama/Llama-3.1-8B-Instruct:novita
```

Initialize tables:
```bash
python -m app.init_db
```

Create or refresh the demo user:
```bash
python -m app.create_demo_user
```

Run the backend manually:
```bash
uvicorn app.main:app --reload --port 8011
```

### 3. Frontend setup
```bash
cd frontend
npm install
npm run dev
```

Frontend URL:
- `http://localhost:5173`

### 4. Run locally with scripts
```bash
chmod +x scripts/run_local.sh scripts/check_local.sh
./scripts/check_local.sh
./scripts/run_local.sh
```

Script URLs:
- Backend: `http://127.0.0.1:8011`
- Health: `http://127.0.0.1:8011/health`
- Frontend: `http://localhost:5173`

The run script can fall back to the bundled Codex Node runtime if the system `node` binary is unavailable or broken.

## Demo Content
A small sample TXT file is included for demo use:
- `backend/data/samples/cellular_respiration_sample.txt`

You can upload that file if you want a quick end-to-end demo without preparing your own notes.

## Demo Flow
1. Start MySQL.
2. Run `python -m app.init_db`.
3. Run `python -m app.create_demo_user`.
4. Start backend and frontend.
5. Open `http://localhost:5173/login`.
6. Log in using the demo credentials from local `backend/.env`.
7. Upload `backend/data/samples/cellular_respiration_sample.txt` or your own TXT/PDF file.
8. Open `My Materials` and confirm processing completed.
9. Open `Ask & Explain`, select the material, and ask a simple question.
10. Open `Generate Quiz`, create a quiz, answer it, and submit it.
11. Open `My Quiz History` and `My Progress` to show saved results.
12. Open `Study Plan`, enter a goal and available time, then generate a plan.

## Troubleshooting
- If login shows `Failed to fetch`, confirm the backend is running on `http://127.0.0.1:8011`.
- If embeddings fail on first use, verify the backend venv is Python 3.11 and rerun `pip install -r requirements.txt`.
- If vector search returns no results, upload the material again and confirm it is marked `processed`.
- If MySQL tables look out of sync during local development, recreate the database and rerun `python -m app.init_db`.
- If the Hugging Face API is unavailable, the app keeps working with safe fallback responses for Ask, Quiz, or Study Plan where implemented.

## Notes
- Keep API keys and secrets in backend `.env` only.
- Do not commit `.env`, `.venv`, `node_modules`, Chroma data, or uploaded files.
- The Hugging Face API key is never exposed to the frontend.
- This project is an assignment-level prototype meant for demo and presentation, not production deployment.
