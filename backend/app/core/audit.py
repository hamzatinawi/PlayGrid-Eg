import json
from typing import Any, Optional

from sqlalchemy.orm import Session

from app.models.user import AuditLog


def log_audit_event(
    db: Session,
    *,
    action: str,
    entity_type: str,
    entity_id: Optional[str] = None,
    actor_id: Optional[int] = None,
    actor_email: Optional[str] = None,
    actor_role: Optional[str] = None,
    details: Optional[dict[str, Any]] = None,
    ip_address: str = "127.0.0.1",
    commit: bool = True,
) -> AuditLog:
    """Persist an enterprise audit trail entry."""
    entry = AuditLog(
        actor_id=actor_id,
        actor_email=actor_email or "anonymous",
        actor_role=actor_role or "public",
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id) if entity_id is not None else None,
        details_json=json.dumps(details or {}, sort_keys=True),
        ip_address=ip_address,
    )
    db.add(entry)
    if commit:
        db.commit()
        db.refresh(entry)
    else:
        db.flush()
    return entry
