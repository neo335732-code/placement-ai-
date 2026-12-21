from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.core.security import create_access_token, hash_password, verify_password
from app.database.session import get_db
from app.models import AuditLog, InterviewReport, InterviewSession, Resume, User
from app.schemas.api import (
    PasswordChange,
    TokenOut,
    UserLogin,
    UserOut,
    UserRegister,
    UserUpdate,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _record_audit(db: Session, user_id: str | None, action: str, resource: str, request: Request, details: dict | None = None):
    ip = request.client.host if request.client else ""
    db.add(
        AuditLog(
            user_id=user_id,
            action=action,
            resource=resource,
            details=details or {},
            ip_address=ip,
        )
    )


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, request: Request, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        role=payload.role,
        college_name=payload.college_name.strip(),
        department=payload.department.strip(),
        graduation_year=payload.graduation_year,
        cgpa=payload.cgpa,
        target_roles=["Full Stack Developer"],
    )
    db.add(user)
    db.flush()
    _record_audit(db, user.id, "user.register", f"user:{user.id}", request, {"role": user.role})
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=user.id, role=user.role)
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenOut)
def login(payload: UserLogin, request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated by an administrator.",
        )
    _record_audit(db, user.id, "user.login", f"user:{user.id}", request)
    db.commit()

    token = create_access_token(subject=user.id, role=user.role)
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)


@router.put("/me", response_model=UserOut)
def update_me(
    payload: UserUpdate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    data = payload.model_dump(exclude_none=True)
    if "preferences" in data and isinstance(current_user.preferences, dict):
        merged_prefs = dict(current_user.preferences)
        merged_prefs.update(data["preferences"])
        data["preferences"] = merged_prefs

    for key, val in data.items():
        setattr(current_user, key, val)

    _record_audit(db, current_user.id, "user.profile_update", f"user:{current_user.id}", request)
    db.commit()
    db.refresh(current_user)
    return UserOut.model_validate(current_user)


@router.post("/change-password")
def change_password(
    payload: PasswordChange,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    current_user.password_hash = hash_password(payload.new_password)
    _record_audit(db, current_user.id, "user.password_change", f"user:{current_user.id}", request)
    db.commit()
    return {"message": "Password updated securely."}


@router.get("/export")
def export_my_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resumes = db.query(Resume).filter(Resume.user_id == current_user.id).all()
    sessions = db.query(InterviewSession).filter(InterviewSession.user_id == current_user.id).all()
    reports = db.query(InterviewReport).filter(InterviewReport.user_id == current_user.id).all()
    return {
        "profile": UserOut.model_validate(current_user).model_dump(),
        "resumes": [
            {
                "id": r.id,
                "filename": r.filename,
                "extracted_data": r.extracted_data,
                "created_at": r.created_at.isoformat(),
            }
            for r in resumes
        ],
        "interview_sessions": [
            {
                "id": s.id,
                "role_title": s.role_title,
                "company_name": s.company_name,
                "status": s.status,
                "overall_score": s.overall_score,
                "created_at": s.created_at.isoformat(),
            }
            for s in sessions
        ],
        "reports_count": len(reports),
    }


@router.delete("/me")
def delete_my_account(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role == "admin":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Admin accounts must be managed via administrator controls.",
        )
    db.delete(current_user)
    db.commit()
    return {"message": "Account and associated data deleted."}
