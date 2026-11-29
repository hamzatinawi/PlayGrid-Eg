from typing import Callable, Optional

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.audit import log_audit_event
from app.core.security import decode_access_token
from app.database import get_db
from app.models.user import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)


def get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "127.0.0.1"


def get_optional_user(
    token: Optional[str] = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> Optional[User]:
    """Return the authenticated User if a valid Bearer token is present, otherwise None."""
    if not token:
        return None
    try:
        payload = decode_access_token(token)
        user_id = payload.get("sub")
        if user_id is None:
            return None
        user = db.query(User).filter(User.id == int(user_id), User.is_active.is_(True)).first()
        return user
    except (jwt.PyJWTError, ValueError, TypeError):
        return None


def get_current_user(
    token: Optional[str] = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Strictly require a valid JWT Bearer token and active User."""
    credentials_exc = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication credentials are missing or invalid.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if not token:
        raise credentials_exc
    try:
        payload = decode_access_token(token)
        user_id = payload.get("sub")
        if user_id is None:
            raise credentials_exc
        user = db.query(User).filter(User.id == int(user_id), User.is_active.is_(True)).first()
        if not user:
            raise credentials_exc
        return user
    except (jwt.PyJWTError, ValueError, TypeError):
        raise credentials_exc


def require_roles(*allowed_roles: str) -> Callable:
    """Return a FastAPI dependency enforcing granular RBAC and logging unauthorized attempts."""

    def _role_guard(
        request: Request,
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ) -> User:
        if current_user.role not in allowed_roles:
            log_audit_event(
                db,
                actor_id=current_user.id,
                actor_email=current_user.email,
                actor_role=current_user.role,
                action="RBAC_ACCESS_DENIED",
                entity_type="endpoint",
                entity_id=request.url.path,
                details={
                    "required_roles": list(allowed_roles),
                    "actual_role": current_user.role,
                    "method": request.method,
                },
                ip_address=get_client_ip(request),
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "message": "Insufficient permissions for this resource.",
                    "required_roles": list(allowed_roles),
                    "current_role": current_user.role,
                },
            )
        return current_user

    return _role_guard
