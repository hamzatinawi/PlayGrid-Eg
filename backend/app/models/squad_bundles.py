from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base


def utc_now() -> datetime:
    """Return current UTC timestamp."""
    return datetime.now(timezone.utc)


class SquadBundle(Base):
    """Persistent group gaming bundle with tiered squad discount and EGP split calculation (Role 2)."""

    __tablename__ = "squad_bundles"

    id = Column(Integer, primary_key=True, index=True)
    share_code = Column(String(24), unique=True, index=True, nullable=False)
    title = Column(String(140), nullable=False)
    host_user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    host_name = Column(String(120), nullable=False)
    squad_size = Column(Integer, nullable=False)
    discount_pct = Column(Float, nullable=False)
    subtotal_egp = Column(Float, nullable=False)
    discount_egp = Column(Float, nullable=False)
    total_egp = Column(Float, nullable=False)
    per_player_egp = Column(Float, nullable=False)
    items_json = Column(Text, default="[]", nullable=False)
    status = Column(String(32), default="OPEN", nullable=False, index=True)  # OPEN | READY
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    slots = relationship(
        "SquadBundleSlot",
        back_populates="bundle",
        order_by="SquadBundleSlot.slot_number.asc()",
        cascade="all, delete-orphan",
    )


class SquadBundleSlot(Base):
    """Individual friend seat inside a SquadBundle showing claim status and exact EGP share."""

    __tablename__ = "squad_bundle_slots"

    id = Column(Integer, primary_key=True, index=True)
    bundle_id = Column(Integer, ForeignKey("squad_bundles.id"), nullable=False, index=True)
    slot_number = Column(Integer, nullable=False)
    claimed_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    claimer_name = Column(String(120), default="", nullable=False)
    share_egp = Column(Float, nullable=False)
    status = Column(String(32), default="OPEN", nullable=False)  # OPEN | CLAIMED
    claimed_at = Column(DateTime(timezone=True), nullable=True)

    bundle = relationship("SquadBundle", back_populates="slots")
