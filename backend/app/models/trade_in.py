from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text

from app.database import Base


def utc_now() -> datetime:
    """Return current UTC timestamp."""
    return datetime.now(timezone.utc)


class TradeInQuote(Base):
    """Persisted instant hardware/disc trade-in valuation quote integrated with Gamepad Lab."""

    __tablename__ = "trade_in_quotes"

    id = Column(Integer, primary_key=True, index=True)
    quote_code = Column(String(24), unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    target_product_id = Column(Integer, ForeignKey("products.id"), nullable=True)
    device_category = Column(String(32), nullable=False)  # CONSOLE | CONTROLLER | GAME_DISC
    device_model = Column(String(140), nullable=False)
    condition_grade = Column(String(20), nullable=False)  # MINT | GOOD | FAIR
    cert_code = Column(String(32), nullable=True, index=True)
    cert_health_grade = Column(String(12), nullable=True)
    cert_max_drift_pct = Column(Float, nullable=True)
    base_value_egp = Column(Float, nullable=False)
    condition_multiplier = Column(Float, nullable=False)
    cert_bonus_multiplier = Column(Float, default=1.0, nullable=False)
    trade_in_value_egp = Column(Float, nullable=False)
    target_price_egp = Column(Float, default=0.0, nullable=False)
    net_payable_egp = Column(Float, default=0.0, nullable=False)
    status = Column(String(24), default="QUOTED", nullable=False)  # QUOTED | PENDING_INSPECTION | APPROVED | REJECTED
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    # v2.1 — checkout linkage + admin approval queue
    order_id = Column(Integer, nullable=True, index=True)
    admin_notes = Column(Text, default="", nullable=True)
    reviewed_by = Column(Integer, nullable=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
