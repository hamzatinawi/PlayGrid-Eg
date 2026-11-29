from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class AuditLogEntry(BaseModel):
    id: int
    actor_id: Optional[int]
    actor_email: Optional[str]
    actor_role: Optional[str]
    action: str
    entity_type: str
    entity_id: Optional[str]
    details_json: str
    ip_address: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AuditStats(BaseModel):
    total_events: int
    failed_logins: int
    rbac_denials: int
    tamper_alerts: int


class AuditLogListResponse(BaseModel):
    total: int
    items: list[AuditLogEntry]
    stats: AuditStats
