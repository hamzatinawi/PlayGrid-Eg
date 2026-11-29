from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class GamepadCertificate(Base):
    """Official diagnostic hardware health certificate issued by the Live Gamepad Lab."""

    __tablename__ = "gamepad_certificates"

    id = Column(Integer, primary_key=True, index=True)
    cert_code = Column(String(32), unique=True, index=True, nullable=False)
    issuer_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    linked_serial_number = Column(String(64), nullable=True, index=True)
    controller_name = Column(String(140), nullable=False)
    connection_type = Column(String(64), default="Web Gamepad API", nullable=False)
    left_drift_pct = Column(Float, nullable=False)
    right_drift_pct = Column(Float, nullable=False)
    l2_max_pressure = Column(Float, nullable=False)
    r2_max_pressure = Column(Float, nullable=False)
    buttons_tested_count = Column(Integer, nullable=False)
    total_buttons_count = Column(Integer, default=16, nullable=False)
    polling_rate_hz = Column(Float, default=60.0, nullable=False)
    health_grade = Column(String(12), nullable=False)
    health_score = Column(Integer, nullable=False)
    is_simulated = Column(Boolean, default=False, nullable=False)
    telemetry_json = Column(Text, default="{}", nullable=False)
    verification_hash = Column(String(64), nullable=False)
    issued_at_iso = Column(String(64), nullable=False)
    issued_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    issuer = relationship("User", back_populates="gamepad_certificates")
