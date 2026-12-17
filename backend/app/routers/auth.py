from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.audit import log_audit_event
from app.core.config import settings
from app.core.rbac import get_client_ip, get_current_user, require_roles
from app.core.security import create_access_token, hash_password, verify_password
from app.database import get_db
from app.models.user import User
from app.schemas.auth import (
    AuthTokenResponse,
    DemoLoginRequest,
    UserLoginRequest,
    UserProfileResponse,
    UserRegisterRequest,
    UserSummaryResponse,
)

router = APIRouter(prefix="/auth", tags=["Authentication & RBAC"])

DEMO_PERSONAS: dict[str, tuple[str, str, str, str, str, str, str]] = {
    "admin": (
        "Tariq El-Masry (Super Admin)",
        "admin@playgrid.eg",
        "Admin@123",
        "super_admin",
        "+201000000001",
        "Cairo",
        "Nasr City, Cairo, Egypt",
    ),
    "customer": (
        "Ziad El-Shenawy (Demo Player)",
        "player@playgrid.eg",
        "Player@123",
        "customer",
        "+201099887766",
        "Cairo",
        "Sheikh Zayed City, Giza, Egypt",
    ),
    "inventory": (
        "Salma Mansour (Inventory)",
        "inventory@playgrid.eg",
        "Inv@123",
        "inventory_manager",
        "+201000000002",
        "Cairo",
        "Heliopolis, Cairo, Egypt",
    ),
}


def ensure_demo_persona(db: Session, persona_key: str) -> User:
    """Idempotently ensure a pre-seeded demo account exists with a valid active bcrypt hash."""
    key = persona_key.strip().lower()
    if key in ("admin@playgrid.eg", "super_admin"):
        key = "admin"
    elif key in ("inventory@playgrid.eg", "inventory_manager"):
        key = "inventory"
    elif key in ("player@playgrid.eg", "player", "customer"):
        key = "customer"

    if key not in DEMO_PERSONAS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported demo persona. Choose 'customer', 'admin', or 'inventory'.",
        )

    full_name, email, default_pw, role, phone, city, address = DEMO_PERSONAS[key]
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            full_name=full_name,
            email=email,
            password_hash=hash_password(default_pw),
            role=role,
            phone=phone,
            city=city,
            shipping_address=address,
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    elif not user.is_active or not user.password_hash.startswith("$2"):
        user.is_active = True
        user.password_hash = hash_password(default_pw)
        db.commit()
        db.refresh(user)
    return user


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
    if settings.DEMO_MODE and normalized_email in ("admin@playgrid.eg", "player@playgrid.eg", "inventory@playgrid.eg"):
        ensure_demo_persona(db, normalized_email)
    user = db.query(User).filter(User.email == normalized_email).first()
    ip = get_client_ip(request)

    password_ok = bool(user and verify_password(payload.password, user.password_hash))
    if not password_ok and settings.DEMO_MODE and user and normalized_email == "player@playgrid.eg":
        # Allow both Player@123 and Gamer@123 on the demo player account for evaluator convenience
        password_ok = payload.password in ("Player@123", "Gamer@123")

    if not user or not password_ok:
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


@router.post("/demo-login", response_model=AuthTokenResponse)
def demo_quick_login(
    payload: DemoLoginRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    """1-Click Demo Quick-Login for evaluators and mobile defense testing (Customer / Admin)."""
    if not settings.DEMO_MODE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Demo Quick-Login is disabled in this environment.",
        )

    user = ensure_demo_persona(db, payload.persona)
    log_audit_event(
        db,
        actor_id=user.id,
        actor_email=user.email,
        actor_role=user.role,
        action="DEMO_QUICK_LOGIN",
        entity_type="auth",
        entity_id=str(user.id),
        details={"persona": payload.persona, "role": user.role},
        ip_address=get_client_ip(request),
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
