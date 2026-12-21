# PLACEMENT AI — Next-Generation AI Interview Ecosystem

**Your Personal AI Interview Coach.**  
An AI-powered smart campus interview & placement readiness ecosystem featuring a signature **Snap-to-Enter** Three.js Web Audio landing experience, real PDF/DOCX resume intelligence, live adaptive voice & text AI interviews, sandboxed multi-language coding rounds, 5-axis rubric evaluation with downloadable PDF reports, and dedicated Placement Officer & Admin portals.

## Key Capabilities
- **Signature Snap-to-Enter Experience**: Local Web Audio API transient detection listens for a real finger snap (zero audio recorded or uploaded), triggers an expanding energy shockwave, shatters the `PLACEMENT AI` logo into 2,500+ scattering particles, warps the 3D starfield, and reveals the platform. Includes Click, `Enter` key, configurable sensitivity, and `prefers-reduced-motion` accessibility.
- **18 Connected Application Pages**: Landing, Login, Registration, Student Dashboard, Resume Analyser, Job Role Selection, Interview Configuration, Live AI Interview Room, Coding Interview, Interview Report, Interview History, AI Improvement Plan, Question Bank, Company Preparation (TCS, Infosys, Wipro, Accenture, Cognizant, Capgemini, Zoho), Student Profile, Settings, Placement Officer Dashboard, and Admin Console.
- **Real AI Engine (`backend/app/ai_engine/`)**: Structured JSON generation and Pydantic schema validation across Resume Analysis, JD Analysis, Adaptive Questioning, 5-Axis Evaluation (`35%` Technical, `25%` Relevance, `20%` Completeness, `10%` Clarity, `10%` Problem-Solving), Contextual Follow-ups, Executive Reports, and 7-Day Improvement Plans.
- **Voice Interview Engine**: Browser Web Speech API transcription + live waveform + editable transcripts + AI Text-to-Speech with playback rate controls and explicit unsupported-browser fallback.
- **Sandboxed Coding Practice**: Python, Java, JavaScript, and C problems routed exclusively through external sandbox providers (Piston / Judge0) — never executed unsandboxed on the application server.

## Project Structure
```
PLACEMENT-AI/
├── frontend/                 # React + Vite + Tailwind + Three.js + Framer Motion + Recharts
├── backend/                  # Python + FastAPI + SQLAlchemy + Alembic + PyMuPDF + DOCX
├── database/schema.sql       # PostgreSQL DDL reference
├── docs/                     # API.md & DEPLOYMENT.md
├── render.yaml               # Render + Managed PostgreSQL Blueprint
├── .env.example              # Environment configuration template
└── README.md
```

## Quick Local Start

### 1. Backend (FastAPI)
```bash
cd backend
cp ../.env.example .env
# Add your GEMINI_API_KEY or OPENAI_API_KEY inside .env (or configure a session key in UI Settings)
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
*Note: If `DATABASE_URL` is omitted in `.env`, the backend uses a local `placement_ai.db` SQLite database automatically for instant zero-config local execution. For PostgreSQL, set `DATABASE_URL` and run `alembic upgrade head`.*

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 3. Seeded Demo Accounts (Local Evaluation)
| Role | Email | Password |
| :--- | :--- | :--- |
| Student | `student@srit.edu` | `Student@123` |
| Placement Officer | `officer@srit.edu` | `Officer@123` |
| Admin | `admin@srit.edu` | `Admin@123` |

## Testing
```bash
cd backend
python -m unittest discover -s tests -v
```
