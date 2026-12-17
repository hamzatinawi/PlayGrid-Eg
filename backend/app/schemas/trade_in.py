from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class TradeInCatalogItem(BaseModel):
    """Supported trade-in hardware or disc baseline valuation."""

    device_category: str
    device_model: str
    base_value_egp: float


class TradeInCatalogResponse(BaseModel):
    """Available trade-in device catalog, condition multipliers, and Gamepad cert bonuses."""

    models: list[TradeInCatalogItem]
    condition_multipliers: dict[str, float]
    cert_bonus_multipliers: dict[str, float]


class TradeInEstimateRequest(BaseModel):
    """Request payload for instant EGP trade-in calculation."""

    device_category: str = Field(..., description="CONSOLE | CONTROLLER | GAME_DISC")
    device_model: str = Field(..., min_length=2, max_length=140)
    condition_grade: str = Field(default="GOOD", description="MINT | GOOD | FAIR")
    cert_code: Optional[str] = Field(default=None, max_length=32)
    target_product_id: Optional[int] = Field(default=None, ge=1)
    target_price_egp: Optional[float] = Field(default=None, ge=0.0)


class TradeInCertMetrics(BaseModel):
    """Live telemetry extracted from Gamepad Lab certificate."""

    cert_code: str
    controller_name: str
    health_grade: str
    health_score: int
    left_drift_pct: float
    right_drift_pct: float
    max_drift_pct: float
    l2_max_pressure: float
    r2_max_pressure: float
    linked_serial_number: Optional[str] = None
    bonus_label: str


class TradeInQuoteResponse(BaseModel):
    """Full transparent EGP trade-in breakdown."""

    id: int
    quote_code: str
    device_category: str
    device_model: str
    condition_grade: str
    base_value_egp: float
    condition_multiplier: float
    cert_bonus_multiplier: float
    trade_in_value_egp: float
    target_product_id: Optional[int] = None
    target_product_title: Optional[str] = None
    target_price_egp: float
    net_payable_egp: float
    cert_metrics: Optional[TradeInCertMetrics] = None
    status: str = "QUOTED"
    order_id: Optional[int] = None
    admin_notes: str = ""
    reviewed_at: Optional[datetime] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
