from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class ConsoleVaultDevice(Base):
    """Registered hardware unit tracked by PlayGrid EG's Anti-Theft Serial Vault."""

    __tablename__ = "console_vault_devices"

    id = Column(Integer, primary_key=True, index=True)
    serial_number = Column(String(64), unique=True, index=True, nullable=False)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    device_type = Column(String(40), nullable=False)
    model_name = Column(String(120), nullable=False)
    status = Column(String(32), default="CLEAN", nullable=False, index=True)
    purchase_date = Column(String(32), default="", nullable=False)
    warranty_expiry = Column(String(32), default="", nullable=False)
    incident_notes = Column(Text, default="", nullable=False)
    police_report_ref = Column(String(80), default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    owner = relationship("User", back_populates="vault_devices")
    events = relationship(
        "VaultEvent",
        back_populates="device",
        order_by="VaultEvent.id.asc()",
        cascade="all, delete-orphan",
    )
    transfer_otps = relationship(
        "OwnershipTransferOTP",
        back_populates="device",
        cascade="all, delete-orphan",
    )


class VaultEvent(Base):
    """Globally chained cryptographic SHA-256 ledger block for hardware lifecycle events."""

    __tablename__ = "vault_events"

    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(Integer, ForeignKey("console_vault_devices.id"), nullable=False, index=True)
    actor_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    event_type = Column(String(48), nullable=False, index=True)
    payload_json = Column(Text, nullable=False)
    event_timestamp_iso = Column(String(64), nullable=False)
    prev_hash = Column(String(64), nullable=False)
    current_hash = Column(String(64), nullable=False, index=True)
    tamper_backup_payload = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    device = relationship("ConsoleVaultDevice", back_populates="events")


class OwnershipTransferOTP(Base):
    """One-time password authorization record for secure P2P hardware ownership transfers."""

    __tablename__ = "ownership_transfer_otps"

    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(Integer, ForeignKey("console_vault_devices.id"), nullable=False, index=True)
    seller_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    buyer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    otp_hash = Column(String(64), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    is_used = Column(Boolean, default=False, nullable=False)
    attempts = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    device = relationship("ConsoleVaultDevice", back_populates="transfer_otps")
