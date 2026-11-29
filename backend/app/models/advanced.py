from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text

from app.database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class SwapListing(Base):
    """Player disc swap listing node for the Multi-Way Graph Swap Engine (Sprint 2)."""

    __tablename__ = "swap_listings"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    offered_title = Column(String(160), nullable=False)
    offered_platform = Column(String(40), nullable=False)
    condition_grade = Column(String(20), default="MINT", nullable=False)
    desired_title = Column(String(160), nullable=False)
    city = Column(String(60), default="Cairo", nullable=False)
    status = Column(String(32), default="OPEN", nullable=False, index=True)
    cycle_id = Column(Integer, ForeignKey("swap_cycles.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class SwapCycle(Base):
    """Detected elementary directed cycle of length 2..4 for atomic multi-way disc swaps."""

    __tablename__ = "swap_cycles"

    id = Column(Integer, primary_key=True, index=True)
    cycle_code = Column(String(32), unique=True, index=True, nullable=False)
    cycle_length = Column(Integer, nullable=False)
    participant_map_json = Column(Text, default="[]", nullable=False)
    status = Column(String(32), default="CYCLE_PROPOSED", nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class SquadCheckout(Base):
    """Shared group checkout session allowing friends to split hardware/bundle costs."""

    __tablename__ = "squad_checkouts"

    id = Column(Integer, primary_key=True, index=True)
    share_code = Column(String(32), unique=True, index=True, nullable=False)
    host_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    target_total_egp = Column(Float, nullable=False)
    status = Column(String(32), default="OPEN", nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)


class SquadContribution(Base):
    """Individual participant funding pledge toward a SquadCheckout."""

    __tablename__ = "squad_contributions"

    id = Column(Integer, primary_key=True, index=True)
    squad_checkout_id = Column(Integer, ForeignKey("squad_checkouts.id"), nullable=False, index=True)
    contributor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    amount_egp = Column(Float, nullable=False)
    payment_status = Column(String(32), default="PLEDGED", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
