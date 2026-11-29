from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    """Core platform user with role-based access control."""

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(32), default="customer", nullable=False, index=True)
    phone = Column(String(32), default="", nullable=False)
    city = Column(String(80), default="Cairo", nullable=False)
    shipping_address = Column(Text, default="Cairo, Egypt", nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    vault_devices = relationship("ConsoleVaultDevice", back_populates="owner")
    gamepad_certificates = relationship("GamepadCertificate", back_populates="issuer")


class AuditLog(Base):
    """Immutable enterprise audit trail for authentication, RBAC, and domain mutations."""

    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    actor_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    actor_email = Column(String(150), nullable=True, index=True)
    actor_role = Column(String(32), nullable=True)
    action = Column(String(80), nullable=False, index=True)
    entity_type = Column(String(60), nullable=False, index=True)
    entity_id = Column(String(80), nullable=True)
    details_json = Column(Text, default="{}", nullable=False)
    ip_address = Column(String(64), default="127.0.0.1", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False, index=True)
