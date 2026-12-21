from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_roles
from app.database.session import get_db
from app.models import (
    CodeSubmission,
    CodingProblem,
    QuestionBankItem,
    QuestionBookmark,
    User,
)
from app.schemas.api import CodeRunRequest, QuestionCreate
from app.services.code_sandbox import CodeSandboxService, SandboxExecutionError

router = APIRouter(tags=["Question Bank, Companies & Coding"])

COMPANIES_CATALOG = [
    {
        "slug": "TCS",
        "name": "TCS",
        "tracks": ["Ninja", "Digital", "Prime"],
        "focus_areas": ["Quantitative Aptitude", "Core Java / Python", "DBMS & SQL", "SDLC & HR"],
        "pattern": "Foundation Aptitude + Coding (2 Problems) + Technical/MR/HR Panel",
    },
    {
        "slug": "INFOSYS",
        "name": "INFOSYS",
        "tracks": ["Systems Engineer", "Digital Specialist Engineer", "Specialist Programmer"],
        "focus_areas": ["Pseudocode & Logical Reasoning", "OOP & Data Structures", "SQL Queries", "Adaptability HR"],
        "pattern": "Online Reasoning & Pseudocode + Coding + Technical/HR Interview",
    },
    {
        "slug": "WIPRO",
        "name": "WIPRO",
        "tracks": ["Project Engineer", "Turbo Hiring"],
        "focus_areas": ["Analytical Aptitude", "Strings & Arrays", "OS & Networking", "Behavioural STAR"],
        "pattern": "Aptitude + Essay/Communication + Coding + Technical & HR",
    },
    {
        "slug": "ACCENTURE",
        "name": "ACCENTURE",
        "tracks": ["Associate Software Engineer", "Advanced ASE"],
        "focus_areas": ["Cognitive & Technical MCQs", "Cloud & Pseudocode", "2 Coding Problems", "Communication Round"],
        "pattern": "Cognitive + Coding + Communication Assessment + Final Interview",
    },
    {
        "slug": "COGNIZANT",
        "name": "COGNIZANT",
        "tracks": ["GenC", "GenC Elevate", "GenC Pro"],
        "focus_areas": ["SQL & Java/Python", "Problem Solving", "Web Basics", "Scenario HR"],
        "pattern": "Skill-based Assessment + Technical Evaluation + HR Discussion",
    },
    {
        "slug": "CAPGEMINI",
        "name": "CAPGEMINI",
        "tracks": ["Analyst", "Senior Analyst (Exceller)"],
        "focus_areas": ["Pseudocode", "Game-based Aptitude", "Cloud & Security Basics", "Technical Interview"],
        "pattern": "Technical MCQ + Communication + Game-based Aptitude + Tech/HR",
    },
    {
        "slug": "ZOHO",
        "name": "ZOHO",
        "tracks": ["Software Developer", "QA Engineer"],
        "focus_areas": ["C / Java Pointers & Memory", "Matrix & String Algorithms", "LLD Console Apps", "Deep Tech HR"],
        "pattern": "Aptitude + Short Programming + Advanced LLD System Round + Tech/HR",
    },
]


@router.get("/questions")
def list_questions(
    category: str | None = Query(default=None),
    role_slug: str | None = Query(default=None),
    company: str | None = Query(default=None),
    difficulty: str | None = Query(default=None),
    search: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(QuestionBankItem)
    if category:
        q = q.filter(QuestionBankItem.category == category)
    if role_slug:
        q = q.filter(QuestionBankItem.role_slug == role_slug)
    if company:
        q = q.filter(QuestionBankItem.company_tag == company)
    if difficulty:
        q = q.filter(QuestionBankItem.difficulty == difficulty)
    if search:
        like = f"%{search.strip()}%"
        q = q.filter(
            QuestionBankItem.title.ilike(like)
            | QuestionBankItem.question_text.ilike(like)
        )

    items = q.order_by(QuestionBankItem.created_at.desc()).all()
    bookmarks = {
        b.question_id: b
        for b in db.query(QuestionBookmark)
        .filter(QuestionBookmark.user_id == current_user.id)
        .all()
    }
    return [
        {
            "id": item.id,
            "title": item.title,
            "question_text": item.question_text,
            "category": item.category,
            "role_slug": item.role_slug,
            "company_tag": item.company_tag,
            "difficulty": item.difficulty,
            "key_concepts": item.key_concepts or [],
            "sample_answer": item.sample_answer,
            "is_ai_generated": item.is_ai_generated,
            "bookmarked": item.id in bookmarks,
            "practiced_count": bookmarks[item.id].practiced_count if item.id in bookmarks else 0,
        }
        for item in items
    ]


@router.post("/questions", status_code=status.HTTP_201_CREATED)
def create_question(
    payload: QuestionCreate,
    current_user: User = Depends(require_roles("officer", "admin")),
    db: Session = Depends(get_db),
):
    item = QuestionBankItem(
        **payload.model_dump(),
        created_by_user_id=current_user.id,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return {"id": item.id, "title": item.title}


@router.post("/questions/{question_id}/bookmark")
def toggle_bookmark(
    question_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = db.query(QuestionBankItem).filter(QuestionBankItem.id == question_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Question not found.")
    bm = (
        db.query(QuestionBookmark)
        .filter(
            QuestionBookmark.user_id == current_user.id,
            QuestionBookmark.question_id == question_id,
        )
        .first()
    )
    if bm:
        db.delete(bm)
        db.commit()
        return {"bookmarked": False}
    db.add(QuestionBookmark(user_id=current_user.id, question_id=question_id, practiced_count=1))
    db.commit()
    return {"bookmarked": True}


@router.get("/companies")
def list_company_prep(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    out = []
    for comp in COMPANIES_CATALOG:
        questions = (
            db.query(QuestionBankItem)
            .filter(QuestionBankItem.company_tag == comp["slug"])
            .all()
        )
        out.append(
            {
                **comp,
                "disclaimer": "AI-generated & curated practice material for preparation — not verified official company questions.",
                "questions": [
                    {
                        "id": q.id,
                        "title": q.title,
                        "question_text": q.question_text,
                        "category": q.category,
                        "difficulty": q.difficulty,
                        "key_concepts": q.key_concepts or [],
                        "sample_answer": q.sample_answer,
                        "is_ai_generated": q.is_ai_generated,
                    }
                    for q in questions
                ],
            }
        )
    return out


@router.get("/coding/problems")
def list_coding_problems(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    problems = db.query(CodingProblem).order_by(CodingProblem.created_at.asc()).all()
    subs = (
        db.query(CodeSubmission)
        .filter(CodeSubmission.user_id == current_user.id)
        .order_by(CodeSubmission.created_at.desc())
        .limit(20)
        .all()
    )
    sandbox = CodeSandboxService().status()
    return {
        "sandbox_status": sandbox,
        "problems": [
            {
                "id": p.id,
                "slug": p.slug,
                "title": p.title,
                "difficulty": p.difficulty,
                "topic": p.topic,
                "company_tags": p.company_tags or [],
                "description": p.description,
                "examples": p.examples or [],
                "constraints": p.constraints or [],
                "starter_code": p.starter_code or {},
                "visible_test_cases": [
                    tc for tc in (p.test_cases or []) if not tc.get("is_hidden", False)
                ],
            }
            for p in problems
        ],
        "recent_submissions": [
            {
                "id": s.id,
                "problem_id": s.problem_id,
                "language": s.language,
                "status": s.status,
                "passed_count": s.passed_count,
                "total_count": s.total_count,
                "execution_time_ms": s.execution_time_ms,
                "created_at": s.created_at.isoformat(),
            }
            for s in subs
        ],
    }


@router.post("/coding/execute")
async def run_or_submit_code(
    payload: CodeRunRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    problem = db.query(CodingProblem).filter(CodingProblem.id == payload.problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Coding problem not found.")

    cases = problem.test_cases or []
    if not payload.submit:
        visible = [tc for tc in cases if not tc.get("is_hidden", False)]
        if visible:
            cases = visible

    sandbox = CodeSandboxService()
    try:
        exec_res = await sandbox.execute_against_test_cases(
            language=payload.language,
            source_code=payload.source_code,
            test_cases=cases,
        )
    except SandboxExecutionError as exc:
        sub = CodeSubmission(
            user_id=current_user.id,
            problem_id=problem.id,
            language=payload.language,
            source_code=payload.source_code,
            status="sandbox_unconfigured",
            passed_count=0,
            total_count=len(cases),
            stderr=str(exc),
        )
        db.add(sub)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    sub = CodeSubmission(
        user_id=current_user.id,
        problem_id=problem.id,
        language=payload.language,
        source_code=payload.source_code,
        status=exec_res["status"],
        passed_count=exec_res["passed_count"],
        total_count=exec_res["total_count"],
        test_results=exec_res["test_results"],
        execution_time_ms=exec_res["execution_time_ms"],
        stdout=exec_res["stdout"],
        stderr=exec_res["stderr"],
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)

    return {
        "submission_id": sub.id,
        **exec_res,
    }
