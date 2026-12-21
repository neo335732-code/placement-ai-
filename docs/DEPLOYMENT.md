# PLACEMENT AI — Deployment & Migration Guide

## Option A: Instant Drag & Drop on Netlify (`frontend/dist`)
You can host the interactive frontend immediately without connecting Git or configuring backend secrets first:
1. Build the production bundle inside `frontend/` (`npm run build`).
2. Confirm `frontend/dist/` contains `index.html`, `assets/`, and `_redirects` (copied automatically from `frontend/public/_redirects` for SPA routing across all routes).
3. Open **https://app.netlify.com/drop** in your browser.
4. Drag and drop the **`PLACEMENT-AI\frontend\dist`** folder onto the Netlify Drop zone.
5. Your public `https://<random-name>.netlify.app` URL goes live immediately with:
   - Full 4-Scene 3D Cloud-to-Campus Drone Intro
   - Landing Page & EN/Tanglish Judge Pitch Showcase (`/pitch`)
   - Interactive Static Preview Portal (1-Click Judge Demo Login -> Dashboard -> Roles/Companies -> **Live Human Interview Room** with `Vikram Menon`, Voice Conversation, Wrong-Reply Reactions, Browser Camera Body Language CV, and Demo Performance Report).
6. To upgrade your Netlify site later to full multi-user PostgreSQL + Server LLM + Resume PDF/DOCX + Coding Sandbox: deploy `backend/` to Render (Section 3 below), set `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api` in `frontend/.env`, run `npm run build`, and re-drop `frontend/dist` (or connect `frontend/` via `frontend/netlify.toml`).

## 1. Environment Configuration
Copy `.env.example` to `.env` in both root/backend and `frontend/.env`:

- **Backend required keys**:
  - `SECRET_KEY`: Random 64-character cryptographic string
  - `DATABASE_URL`: `postgresql+psycopg2://USER:PASSWORD@HOST:5432/placement_ai`
  - `LLM_PROVIDER`: `gemini` | `openai` | `openai_compatible`
  - `LLM_MODEL`: e.g. `gemini-2.5-flash` or `gpt-4o-mini`
  - `GEMINI_API_KEY` or `OPENAI_API_KEY`
  - `CODE_SANDBOX_PROVIDER`: `piston` (with `PISTON_API_URL`) or `judge0` (with `JUDGE0_API_URL` + `JUDGE0_API_KEY`)
  - `FRONTEND_ORIGIN`: Deployed Vercel URL (e.g. `https://placement-ai.vercel.app`)
- **Frontend required keys** (`frontend/.env`):
  - `VITE_API_BASE_URL`: `https://<your-backend-domain>/api`

## 2. Database Setup & Alembic Migrations (PostgreSQL)
1. Provision a PostgreSQL 16+ database (local PostgreSQL, Neon, Supabase, or Render Managed PostgreSQL).
2. Run initial schema migration from `backend/`:
   ```bash
   alembic upgrade head
   ```
   Or apply the reference SQL DDL in `database/schema.sql`.
3. On server boot, `main.py` idempotently seeds the 10 core job roles, Question Bank items, Coding Problems, and default evaluation accounts (`student@srit.edu`, `officer@srit.edu`, `admin@srit.edu` — change demo passwords immediately in production).

## 3. Deploying Backend to Render
1. Connect your repository to Render using the root `render.yaml` Blueprint.
2. Render automatically provisions the `placement-ai-db` PostgreSQL instance and `placement-ai-backend` Python web service (`uvicorn main:app --host 0.0.0.0 --port $PORT`).
3. Set `GEMINI_API_KEY` (or `OPENAI_API_KEY`) and `FRONTEND_ORIGIN` in the Render dashboard.

## 4. Deploying Frontend to Vercel
1. Import the `frontend/` directory as a Vercel project (Framework Preset: **Vite**).
2. `frontend/vercel.json` handles SPA rewrites so all 18 client routes work directly on reload.
3. Set `VITE_API_BASE_URL` to `https://<your-render-service>.onrender.com/api` and deploy.
