import csv
import io
from typing import Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.rbac import require_roles
from app.database import get_db
from app.models.user import AuditLog, User
from app.schemas.audit import AuditLogEntry, AuditLogListResponse, AuditStats

router = APIRouter(prefix="/audit-logs", tags=["Enterprise Audit Trail"])


def _apply_filters(query, action: Optional[str], entity_type: Optional[str], search: Optional[str]):
    if action:
        query = query.filter(AuditLog.action == action.strip())
    if entity_type:
        query = query.filter(AuditLog.entity_type == entity_type.strip())
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                AuditLog.actor_email.ilike(term),
                AuditLog.action.ilike(term),
                AuditLog.entity_type.ilike(term),
                AuditLog.entity_id.ilike(term),
                AuditLog.details_json.ilike(term),
            )
        )
    return query


@router.get("", response_model=AuditLogListResponse)
def list_audit_logs(
    action: Optional[str] = Query(default=None),
    entity_type: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(require_roles("super_admin")),
    db: Session = Depends(get_db),
):
    """Query enterprise audit logs with filtering, pagination, and security stats (Super Admin only)."""
    base_query = _apply_filters(db.query(AuditLog), action, entity_type, search)
    total = base_query.count()
    rows = base_query.order_by(AuditLog.id.desc()).offset(offset).limit(limit).all()

    total_events = db.query(AuditLog).count()
    failed_logins = db.query(AuditLog).filter(AuditLog.action == "USER_LOGIN_FAILED").count()
    rbac_denials = db.query(AuditLog).filter(AuditLog.action == "RBAC_ACCESS_DENIED").count()
    tamper_alerts = db.query(AuditLog).filter(
        AuditLog.action.in_(["DEMO_TAMPER_SIMULATED", "CHAIN_INTEGRITY_FAILED"])
    ).count()

    return AuditLogListResponse(
        total=total,
        items=[AuditLogEntry.model_validate(r) for r in rows],
        stats=AuditStats(
            total_events=total_events,
            failed_logins=failed_logins,
            rbac_denials=rbac_denials,
            tamper_alerts=tamper_alerts,
        ),
    )


@router.get("/export")
def export_audit_logs_csv(
    action: Optional[str] = Query(default=None),
    entity_type: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    current_user: User = Depends(require_roles("super_admin")),
    db: Session = Depends(get_db),
):
    """Export filtered audit trail entries as a downloadable CSV report (Super Admin only)."""
    rows = (
        _apply_filters(db.query(AuditLog), action, entity_type, search)
        .order_by(AuditLog.id.desc())
        .limit(1000)
        .all()
    )

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        ["id", "created_at", "actor_id", "actor_email", "actor_role", "action", "entity_type", "entity_id", "ip_address", "details_json"]
    )
    for row in rows:
        writer.writerow([
            row.id,
            row.created_at.isoformat() if row.created_at else "",
            row.actor_id if row.actor_id is not None else "",
            row.actor_email or "",
            row.actor_role or "",
            row.action,
            row.entity_type,
            row.entity_id or "",
            row.ip_address,
            row.details_json,
        ])

    buffer.seek(0)
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=playgrid_audit_logs.csv"},
    )
