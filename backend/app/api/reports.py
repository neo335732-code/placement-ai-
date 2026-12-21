from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.ai_engine.engine import PlacementAIEngine
from app.ai_engine.llm_client import AIConfigurationError, AIProviderError, LLMClient
from app.core.deps import get_current_user, get_llm_override_headers
from app.database.session import get_db
from app.models import (
    CodeSubmission,
    ImprovementPlan,
    ImprovementTask,
    InterviewReport,
    InterviewSession,
    Resume,
    User,
)
from app.services.pdf_report import generate_interview_report_pdf

router = APIRouter(tags=["Analytics, Reports & Improvement Plan"])


@router.get("/dashboard/student")
def student_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sessions = (
        db.query(InterviewSession)
        .filter(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.created_at.desc())
        .all()
    )
    completed = [s for s in sessions if s.status == "completed" and s.overall_score is not None]
    total_interviews = len(sessions)
    completed_count = len(completed)

    avg_score = (
        round(sum(s.overall_score for s in completed) / completed_count, 1)
        if completed_count
        else 0.0
    )
    best_score = round(max((s.overall_score for s in completed), default=0.0), 1)
    tech_avg = (
        round(
            sum(s.technical_score or 0 for s in completed) / completed_count, 1
        )
        if completed_count
        else 0.0
    )
    comm_avg = (
        round(
            sum(s.communication_score or 0 for s in completed) / completed_count, 1
        )
        if completed_count
        else 0.0
    )

    weekly_progress = [
        {
            "label": f"Session {idx + 1}",
            "date": s.created_at.strftime("%b %d"),
            "overall": round(s.overall_score or 0, 1),
            "technical": round(s.technical_score or 0, 1),
            "communication": round(s.communication_score or 0, 1),
        }
        for idx, s in enumerate(reversed(completed[:8]))
    ]

    reports = (
        db.query(InterviewReport)
        .filter(InterviewReport.user_id == current_user.id)
        .order_by(InterviewReport.created_at.desc())
        .limit(5)
        .all()
    )
    gap_freq: dict[str, int] = {}
    for rep in reports:
        for g in rep.skill_gaps or []:
            gap_freq[g] = gap_freq.get(g, 0) + 1
    skill_gaps = [
        {"skill": k, "frequency": v}
        for k, v in sorted(gap_freq.items(), key=lambda x: -x[1])[:6]
    ]

    resumes = db.query(Resume).filter(Resume.user_id == current_user.id).count()
    code_subs = db.query(CodeSubmission).filter(CodeSubmission.user_id == current_user.id).count()
    plan = (
        db.query(ImprovementPlan)
        .filter(ImprovementPlan.user_id == current_user.id)
        .order_by(ImprovementPlan.created_at.desc())
        .first()
    )
    recommended_practice = (
        [
            {
                "id": t.id,
                "title": t.title,
                "skill_tag": t.skill_tag,
                "task_type": t.task_type,
                "is_completed": t.is_completed,
            }
            for t in plan.tasks[:4]
        ]
        if plan
        else []
    )

    return {
        "stats": {
            "total_interviews": total_interviews,
            "completed_interviews": completed_count,
            "average_score": avg_score,
            "best_score": best_score,
            "technical_knowledge": tech_avg,
            "communication_clarity": comm_avg,
            "resumes_uploaded": resumes,
            "coding_submissions": code_subs,
        },
        "weekly_progress": weekly_progress,
        "recent_interviews": [
            {
                "id": s.id,
                "role_title": s.role_title,
                "company_name": s.company_name,
                "interview_category": s.interview_category,
                "status": s.status,
                "overall_score": s.overall_score,
                "created_at": s.created_at.isoformat(),
            }
            for s in sessions[:5]
        ],
        "skill_gap_analysis": skill_gaps,
        "recommended_practice": recommended_practice,
    }


@router.get("/reports")
def list_reports(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sessions = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.user_id == current_user.id,
            InterviewSession.status == "completed",
        )
        .order_by(InterviewSession.completed_at.desc())
        .all()
    )
    out = []
    for s in sessions:
        rep = s.report
        out.append(
            {
                "session_id": s.id,
                "role_title": s.role_title,
                "company_name": s.company_name,
                "overall_score": s.overall_score or 0,
                "technical_score": s.technical_score or 0,
                "relevance_score": s.relevance_score or 0,
                "completeness_score": s.completeness_score or 0,
                "communication_score": s.communication_score or 0,
                "problem_solving_score": s.problem_solving_score or 0,
                "readiness_verdict": rep.readiness_verdict if rep else "Completed",
                "completed_at": (s.completed_at or s.created_at).isoformat(),
            }
        )
    return out


@router.get("/reports/{session_id}")
def get_report_detail(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(InterviewSession).filter(InterviewSession.id == session_id)
    if current_user.role == "student":
        query = query.filter(InterviewSession.user_id == current_user.id)
    session = query.first()
    if not session or not session.report:
        raise HTTPException(status_code=404, detail="Interview report not found.")
    if current_user.role == "officer" and session.user_id != current_user.id:
        owner = db.query(User).filter(User.id == session.user_id).first()
        if not owner or not (owner.preferences or {}).get("share_with_placement_cell", False):
            raise HTTPException(
                status_code=403,
                detail="Student has not authorized sharing individual reports with the Placement Cell.",
            )

    rep = session.report
    return {
        "session": {
            "id": session.id,
            "role_title": session.role_title,
            "company_name": session.company_name,
            "interview_category": session.interview_category,
            "difficulty": session.difficulty,
            "duration_seconds": session.duration_seconds,
            "overall_score": session.overall_score,
            "technical_score": session.technical_score,
            "relevance_score": session.relevance_score,
            "completeness_score": session.completeness_score,
            "communication_score": session.communication_score,
            "problem_solving_score": session.problem_solving_score,
            "visual_metrics": getattr(session, "visual_metrics", None) or {},
            "completed_at": session.completed_at.isoformat() if session.completed_at else None,
        },
        "visual_metrics": getattr(session, "visual_metrics", None) or {},
        "report": {
            "id": rep.id,
            "overall_score": rep.overall_score,
            "strengths": rep.strengths or [],
            "weaknesses": rep.weaknesses or [],
            "skill_gaps": rep.skill_gaps or [],
            "learning_recommendations": rep.learning_recommendations or [],
            "executive_summary": rep.executive_summary,
            "readiness_verdict": rep.readiness_verdict,
            "ai_provider_used": rep.ai_provider_used,
            "created_at": rep.created_at.isoformat(),
        },
        "turns": [
            {
                "id": t.id,
                "turn_number": t.turn_number,
                "question_text": t.question_text,
                "question_type": t.question_type,
                "difficulty_level": t.difficulty_level,
                "answer_text": t.answer_text,
                "technical_accuracy": t.technical_accuracy,
                "relevance": t.relevance,
                "completeness": t.completeness,
                "communication_clarity": t.communication_clarity,
                "problem_solving": t.problem_solving,
                "weighted_score": t.weighted_score,
                "correct_concepts": t.correct_concepts or [],
                "missing_concepts": t.missing_concepts or [],
                "incorrect_info": t.incorrect_info or [],
                "improved_sample_answer": t.improved_sample_answer or "",
                "explanation": t.explanation or "",
                "suggested_next_topic": t.suggested_next_topic or "",
            }
            for t in session.turns
        ],
    }


@router.get("/reports/{session_id}/pdf")
def download_report_pdf(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(InterviewSession).filter(InterviewSession.id == session_id)
    if current_user.role == "student":
        query = query.filter(InterviewSession.user_id == current_user.id)
    session = query.first()
    if not session or not session.report:
        raise HTTPException(status_code=404, detail="Interview report not found.")
    if current_user.role == "officer" and session.user_id != current_user.id:
        owner = db.query(User).filter(User.id == session.user_id).first()
        if not owner or not (owner.preferences or {}).get("share_with_placement_cell", False):
            raise HTTPException(
                status_code=403,
                detail="Student has not authorized sharing individual reports with the Placement Cell.",
            )

    owner = db.query(User).filter(User.id == session.user_id).first()
    pdf_bytes = generate_interview_report_pdf(
        candidate_name=owner.full_name if owner else current_user.full_name,
        session_data={
            "role_title": session.role_title,
            "company_name": session.company_name,
            "technical_score": session.technical_score,
            "relevance_score": session.relevance_score,
            "completeness_score": session.completeness_score,
            "communication_score": session.communication_score,
            "problem_solving_score": session.problem_solving_score,
            "visual_metrics": getattr(session, "visual_metrics", None) or {},
        },
        report_data={
            "overall_score": session.report.overall_score,
            "readiness_verdict": session.report.readiness_verdict,
            "executive_summary": session.report.executive_summary,
            "strengths": session.report.strengths,
            "weaknesses": session.report.weaknesses,
            "skill_gaps": session.report.skill_gaps,
            "learning_recommendations": session.report.learning_recommendations,
        },
        turns=[
            {
                "turn_number": t.turn_number,
                "question_text": t.question_text,
                "weighted_score": t.weighted_score,
                "explanation": t.explanation,
            }
            for t in session.turns
        ],
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="placement-ai-report-{session_id[:8]}.pdf"'
        },
    )


@router.get("/improvement-plan")
def get_improvement_plan(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = (
        db.query(ImprovementPlan)
        .filter(ImprovementPlan.user_id == current_user.id)
        .order_by(ImprovementPlan.created_at.desc())
        .first()
    )
    completed_sessions = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.user_id == current_user.id,
            InterviewSession.status == "completed",
        )
        .order_by(InterviewSession.created_at.asc())
        .all()
    )
    score_trend = [
        {
            "session": f"#{i + 1}",
            "role": s.role_title,
            "score": round(s.overall_score or 0, 1),
        }
        for i, s in enumerate(completed_sessions)
    ]

    if not plan:
        return {
            "plan": None,
            "score_trend": score_trend,
        }

    return {
        "plan": {
            "id": plan.id,
            "weak_skills": plan.weak_skills or [],
            "recommended_topics": plan.recommended_topics or [],
            "daily_plan_summary": plan.daily_plan_summary,
            "created_at": plan.created_at.isoformat(),
            "tasks": [
                {
                    "id": t.id,
                    "day_number": t.day_number,
                    "title": t.title,
                    "skill_tag": t.skill_tag,
                    "task_type": t.task_type,
                    "description": t.description,
                    "is_completed": t.is_completed,
                    "completed_at": t.completed_at.isoformat() if t.completed_at else None,
                }
                for t in plan.tasks
            ],
        },
        "score_trend": score_trend,
    }


class GeneratePlanRequest(BaseModel):
    role_title: str = "Full Stack Developer"
    weak_skills: list[str] = []


@router.post("/improvement-plan/generate")
async def generate_plan_now(
    payload: GeneratePlanRequest,
    current_user: User = Depends(get_current_user),
    llm_headers: dict = Depends(get_llm_override_headers),
    db: Session = Depends(get_db),
):
    llm = LLMClient(
        override_key=llm_headers.get("api_key"),
        override_provider=llm_headers.get("provider"),
        override_model=llm_headers.get("model"),
    )
    if not llm.is_configured():
        raise HTTPException(
            status_code=503,
            detail="LLM API credentials are not configured to generate an AI improvement plan.",
        )

    latest_rep = (
        db.query(InterviewReport)
        .filter(InterviewReport.user_id == current_user.id)
        .order_by(InterviewReport.created_at.desc())
        .first()
    )
    weak = payload.weak_skills or (latest_rep.skill_gaps if latest_rep else []) or [payload.role_title]
    summary = latest_rep.executive_summary if latest_rep else f"Preparation roadmap for {payload.role_title}."

    engine = PlacementAIEngine(llm)
    try:
        ai_plan = await engine.generate_improvement_plan(
            role_title=payload.role_title,
            weak_skills=weak,
            report_summary=summary,
            skill_gaps=weak,
        )
    except (AIConfigurationError, AIProviderError) as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    plan = ImprovementPlan(
        user_id=current_user.id,
        source_report_id=latest_rep.id if latest_rep else None,
        weak_skills=ai_plan.weak_skills,
        recommended_topics=ai_plan.recommended_topics,
        daily_plan_summary=ai_plan.daily_plan_summary,
    )
    db.add(plan)
    db.flush()
    for t in ai_plan.tasks:
        db.add(
            ImprovementTask(
                plan_id=plan.id,
                user_id=current_user.id,
                day_number=t.day_number,
                title=t.title,
                skill_tag=t.skill_tag,
                task_type=t.task_type,
                description=t.description,
            )
        )
    db.commit()
    return get_improvement_plan(current_user=current_user, db=db)


@router.patch("/improvement-plan/tasks/{task_id}/toggle")
def toggle_plan_task(
    task_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = (
        db.query(ImprovementTask)
        .filter(
            ImprovementTask.id == task_id,
            ImprovementTask.user_id == current_user.id,
        )
        .first()
    )
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    task.is_completed = not task.is_completed
    task.completed_at = datetime.now(timezone.utc) if task.is_completed else None
    db.commit()
    return {
        "id": task.id,
        "is_completed": task.is_completed,
        "completed_at": task.completed_at.isoformat() if task.completed_at else None,
    }
