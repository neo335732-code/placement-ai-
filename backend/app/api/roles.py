import re
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.ai_engine.engine import PlacementAIEngine
from app.ai_engine.llm_client import AIConfigurationError, AIProviderError, LLMClient
from app.core.deps import get_current_user, get_llm_override_headers
from app.database.session import get_db
from app.models import JobRole, User
from app.schemas.api import JobRoleCreate

router = APIRouter(prefix="/roles", tags=["Job Roles"])


class JDAnalyzeRequest(BaseModel):
    role_title: str
    company_name: str = ""
    job_description: str
    skills: list[str] = []


def _serialize_role(r: JobRole) -> dict:
    return {
        "id": r.id,
        "slug": r.slug,
        "title": r.title,
        "category": r.category,
        "description": r.description,
        "required_skills": r.required_skills or [],
        "experience_levels": r.experience_levels or [],
        "is_custom": r.is_custom,
    }


@router.get("")
def list_roles(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(JobRole)
        .filter(
            or_(
                JobRole.is_custom == False,  # noqa: E712
                JobRole.created_by_user_id == current_user.id,
            )
        )
        .order_by(JobRole.is_custom.asc(), JobRole.title.asc())
        .all()
    )
    return [_serialize_role(r) for r in rows]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_custom_role(
    payload: JobRoleCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    base_slug = re.sub(r"[^a-z0-9]+", "-", payload.title.lower()).strip("-") or "custom"
    slug = f"{base_slug}-{uuid.uuid4().hex[:6]}"
    role = JobRole(
        slug=slug,
        title=payload.title.strip(),
        category=payload.category.strip(),
        description=payload.description.strip(),
        required_skills=payload.required_skills,
        experience_levels=payload.experience_levels,
        is_custom=True,
        created_by_user_id=current_user.id,
    )
    db.add(role)
    db.commit()
    db.refresh(role)
    return _serialize_role(role)


@router.post("/analyze-jd")
async def analyze_job_description(
    payload: JDAnalyzeRequest,
    current_user: User = Depends(get_current_user),
    llm_headers: dict = Depends(get_llm_override_headers),
):
    llm = LLMClient(
        override_key=llm_headers.get("api_key"),
        override_provider=llm_headers.get("provider"),
        override_model=llm_headers.get("model"),
    )
    if not llm.is_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="LLM API credentials are not configured. Set GEMINI_API_KEY or OPENAI_API_KEY to analyze job descriptions.",
        )
    engine = PlacementAIEngine(llm)
    try:
        res = await engine.analyze_job_description(
            payload.role_title,
            payload.company_name,
            payload.job_description,
            payload.skills,
        )
        return res.model_dump()
    except (AIConfigurationError, AIProviderError) as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
