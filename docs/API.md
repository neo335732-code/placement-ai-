# PLACEMENT AI — REST API Reference

Base URL: `http://localhost:8000/api` (or `https://<your-backend>/api`)

Authentication: Bearer JWT (`Authorization: Bearer <token>`).
Optional BYOK LLM session override headers (never logged or stored):
- `X-LLM-Api-Key`
- `X-LLM-Provider` (`gemini` | `openai` | `openai_compatible`)
- `X-LLM-Model`

## System & Health
- `GET /health` — Service health probe.
- `GET /api/system/status` — Database dialect, AI provider configuration status, and sandbox execution provider status.

## Authentication & Profile
- `POST /api/auth/register` — Register `student` or `officer` account.
- `POST /api/auth/login` — Authenticate and receive JWT access token.
- `GET /api/auth/me` — Fetch authenticated user profile.
- `PUT /api/auth/me` — Update profile fields & preferences (`voice_enabled`, `tts_rate`, `snap_threshold`, `reduced_motion`).
- `POST /api/auth/change-password` — Change password with Argon2id verification.
- `GET /api/auth/export` — Export personal profile, resumes, and interview history as JSON.
- `DELETE /api/auth/me` — Delete student/officer account and associated data.

## Resume Intelligence
- `GET /api/resumes` — List user's uploaded resumes.
- `POST /api/resumes/upload` — Multipart upload (`.pdf` / `.docx`, magic-byte verified), parses text via PyMuPDF/DOCX parser + baseline structured fields + LLM intelligence if configured.
- `GET /api/resumes/{resume_id}` — Fetch single resume record.
- `PUT /api/resumes/{resume_id}` — Update edited extracted resume fields.
- `POST /api/resumes/{resume_id}/analyze` — Trigger LLM analysis (`technical_questions`, `project_questions`, `skill_questions`, `recommended_roles`, `missing_skills`, `ats_readiness_score`).
- `DELETE /api/resumes/{resume_id}` — Remove stored file and record.

## Job Roles
- `GET /api/roles` — List 10 core career roles + user's custom roles.
- `POST /api/roles` — Create a custom job role.
- `POST /api/roles/analyze-jd` — Run LLM competency & interview strategy extraction on a job description.

## Live AI Interview Engine
- `GET /api/interviews` — List user's interview sessions.
- `POST /api/interviews/configure` — Configure session parameters (`resume_id`, `role_title`, `company_name`, `job_description`, `selected_skills`, `experience_level`, `interview_category`, `difficulty`, `mode`, `total_questions`).
- `POST /api/interviews/{session_id}/start` — Start session and generate Question 1 via LLM.
- `POST /api/interviews/{session_id}/answer` — Submit answer, compute 5-metric weighted score (`35%` Technical, `25%` Relevance, `20%` Completeness, `10%` Clarity, `10%` Problem-Solving), trigger adaptive difficulty or contextual follow-up, and generate next question (or finalize on last turn).
- `POST /api/interviews/{session_id}/complete` — Finalize session early and generate `InterviewReport` + `ImprovementPlan`.
- `GET /api/interviews/{session_id}` — Retrieve full session, turns, and report.

## Analytics, Reports & Improvement Plan
- `GET /api/dashboard/student` — Student KPI metrics, weekly progression, skill-gap frequency, recent interviews, and recommended tasks.
- `GET /api/reports` — List completed interview reports.
- `GET /api/reports/{session_id}` — Detailed report breakdown & per-turn evaluations.
- `GET /api/reports/{session_id}/pdf` — Download generated PDF performance report.
- `GET /api/improvement-plan` — Fetch active 7-day plan and score trend.
- `POST /api/improvement-plan/generate` — Generate/regenerate a 7-day improvement plan via LLM.
- `PATCH /api/improvement-plan/tasks/{task_id}/toggle` — Toggle completion status of a daily task.

## Question Bank, Company Prep & Coding Sandbox
- `GET /api/questions` — Filterable question bank (`category`, `role_slug`, `company`, `difficulty`, `search`).
- `POST /api/questions` — Officer/Admin endpoint to publish new questions.
- `POST /api/questions/{question_id}/bookmark` — Toggle question bookmark.
- `GET /api/companies` — TCS, Infosys, Wipro, Accenture, Cognizant, Capgemini & Zoho tracks (clearly flagged as AI-generated practice material).
- `GET /api/coding/problems` — List DSA coding problems (`python`, `java`, `javascript`, `c`) & sandbox status.
- `POST /api/coding/execute` — Execute code via configured external sandbox (`piston` or `judge0`), never locally on the API server.

## Placement Officer & Admin
- `GET /api/officer/overview` — Campus KPIs, department averages, skill gaps, student roster, and campaigns (`officer` | `admin`).
- `POST /api/officer/campaigns` — Create & assign campus preparation campaigns (`officer` | `admin`).
- `GET /api/student/campaigns` — View campaigns assigned to current student.
- `GET /api/admin/overview` — System metrics, user list, and audit logs (`admin`).
- `PATCH /api/admin/users/{user_id}` — Update user role or activation status (`admin`).
