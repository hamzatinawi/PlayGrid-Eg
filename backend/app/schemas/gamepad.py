from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict, Field


class GamepadCertificateCreateRequest(BaseModel):
    controller_name: str = Field(..., min_length=2, max_length=140)
    connection_type: str = Field(default="Web Gamepad API", max_length=64)
    left_drift_pct: float = Field(..., ge=0.0, le=100.0)
    right_drift_pct: float = Field(..., ge=0.0, le=100.0)
    l2_max_pressure: float = Field(..., ge=0.0, le=100.0)
    r2_max_pressure: float = Field(..., ge=0.0, le=100.0)
    buttons_tested_count: int = Field(..., ge=0, le=32)
    total_buttons_count: int = Field(default=16, ge=1, le=32)
    polling_rate_hz: float = Field(default=60.0, ge=1.0, le=2000.0)
    is_simulated: bool = False
    linked_serial_number: Optional[str] = Field(default=None, max_length=64)
    telemetry_json: dict[str, Any] = Field(default_factory=dict)
    # v2.1 — PlayGrid Hardware Lab advanced diagnostics (all optional, backwards compatible)
    left_circularity_error_pct: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    right_circularity_error_pct: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    l2_linearity_pct: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    r2_linearity_pct: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    avg_input_latency_ms: Optional[float] = Field(default=None, ge=0.0, le=2000.0)
    haptics_passed: Optional[bool] = None
    auto_register_vault: bool = False


class BoostedTradeInOffer(BaseModel):
    eligible: bool
    device_model: str
    condition_grade: str
    base_value_egp: float
    standard_value_egp: float
    boosted_value_egp: float
    boost_egp: float
    boost_pct: float
    label: str


class GamepadCertificateResponse(BaseModel):
    id: int
    cert_code: str
    issuer_id: int
    issuer_masked: str
    linked_serial_number: Optional[str]
    linked_device_status: Optional[str] = None
    controller_name: str
    connection_type: str
    left_drift_pct: float
    right_drift_pct: float
    l2_max_pressure: float
    r2_max_pressure: float
    buttons_tested_count: int
    total_buttons_count: int
    polling_rate_hz: float
    health_grade: str
    health_score: int
    is_simulated: bool
    telemetry_json: str
    verification_hash: str
    issued_at_iso: str
    issued_at: datetime
    advanced_metrics: dict[str, Any] = Field(default_factory=dict)
    boosted_trade_in: Optional[BoostedTradeInOffer] = None

    model_config = ConfigDict(from_attributes=True)
