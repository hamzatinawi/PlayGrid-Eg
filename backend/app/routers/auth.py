from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.audit import log_audit_event
from app.core.rbac import get_client_ip, get_current_user, require_roles
from app.core.security import create_access_token, hash_password, verify_password
from app.database import get_db
from app.models.user import User
from app.schemas.auth import (
    AuthTokenResponse,
    UserLoginRequest,
    UserProfileResponse,
    UserRegisterRequest,
    UserSummaryResponse,
)

router = APIRouter(prefix="/auth", tags=["Authentication & RBAC"])


@router.post("/register", response_model=AuthTokenResponse, status_code=status.HTTP_201_CREATED)
def register_user(
    payload: UserRegisterRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    """Register a new customer account using bcrypt password hashing."""
    normalized_email = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        full_name=payload.full_name.strip(),
        email=normalized_email,
        password_hash=hash_password(payload.password),
        role="customer",
        phone=payload.phone.strip(),
        city=payload.city.strip() or "Cairo",
        shipping_address=payload.shipping_address.strip() or "Cairo, Egypt",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    log_audit_event(
        db,
        actor_id=user.id,
        actor_email=user.email,
        actor_role=user.role,
        action="USER_REGISTERED",
        entity_type="user",
        entity_id=str(user.id),
        details={"city": user.city},
        ip_address=get_client_ip(request),
    )

    token = create_access_token({"sub": str(user.id), "email": user.email, "role": user.role})
    return AuthTokenResponse(access_token=token, user=UserProfileResponse.model_validate(user))


@router.post("/login", response_model=AuthTokenResponse)
def login_user(
    payload: UserLoginRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    """Authenticate credentials and issue a signed JWT token."""
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    ip = get_client_ip(request)

    if not user or not verify_password(payload.password, user.password_hash):
        log_audit_event(
            db,
            actor_id=user.id if user else None,
            actor_email=normalized_email,
            actor_role=user.role if user else "unknown",
            action="USER_LOGIN_FAILED",
            entity_type="auth",
            entity_id=normalized_email,
            details={"reason": "invalid_credentials"},
            ip_address=ip,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled.",
        )

    log_audit_event(
        db,
        actor_id=user.id,
        actor_email=user.email,
        actor_role=user.role,
        action="USER_LOGIN_SUCCESS",
        entity_type="auth",
        entity_id=str(user.id),
        details={"role": user.role},
        ip_address=ip,
    )

    token = create_access_token({"sub": str(user.id), "email": user.email, "role": user.role})
    return AuthTokenResponse(access_token=token, user=UserProfileResponse.model_validate(user))


@router.get("/me", response_model=UserProfileResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Return the authenticated user's profile."""
    return current_user


@router.get("/users", response_model=list[UserSummaryResponse])
def list_users(
    current_user: User = Depends(require_roles("super_admin")),
    db: Session = Depends(get_db),
):
    """List all registered users (Super Admin only)."""
    return db.query(User).order_by(User.id.asc()).all()
