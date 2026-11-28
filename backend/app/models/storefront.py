from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text

from app.database import Base


def utc_now() -> datetime:
    """Return current UTC timestamp."""
    return datetime.now(timezone.utc)


class ProductTrustProfile(Base):
    """Role 2 extension metadata linking catalog listings to condition, Arabic search, and Vault/Gamepad verification."""

    __tablename__ = "product_trust_profiles"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), unique=True, nullable=False, index=True)
    condition = Column(String(32), default="NEW", nullable=False, index=True)  # NEW | VERIFIED_PRE_OWNED
    condition_grade = Column(String(32), default="FACTORY_SEALED", nullable=False)  # FACTORY_SEALED | MINT | GOOD
    linked_serial_number = Column(String(64), nullable=True, index=True)
    linked_cert_code = Column(String(32), nullable=True, index=True)
    arabic_keywords = Column(String(255), default="", nullable=False)
    warranty_months = Column(Integer, default=12, nullable=False)
    inspection_summary = Column(Text, default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
