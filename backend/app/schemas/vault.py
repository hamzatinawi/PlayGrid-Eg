from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict, Field


class VaultRegisterRequest(BaseModel):
    serial_number: str = Field(..., min_length=4, max_length=64)
    device_type: str = Field(..., min_length=2, max_length=40)
    model_name: str = Field(..., min_length=2, max_length=120)
    purchase_date: str = Field(default="", max_length=32)
    warranty_expiry: str = Field(default="", max_length=32)


class MaintenanceLogRequest(BaseModel):
    service_type: str = Field(..., min_length=2, max_length=120)
    technician_notes: str = Field(..., min_length=2, max_length=500)
    cost_egp: float = Field(default=0.0, ge=0.0)


class ReportStolenRequest(BaseModel):
    incident_notes: str = Field(..., min_length=5, max_length=500)
    police_report_ref: str = Field(default="", max_length=80)


class RecoverDeviceRequest(BaseModel):
    resolution_notes: str = Field(default="Verified recovered by rightful owner.", max_length=500)


class TransferInitiateRequest(BaseModel):
    buyer_email: str = Field(..., min_length=5, max_length=150)


class TransferConfirmRequest(BaseModel):
    otp_code: str = Field(..., min_length=6, max_length=6)


class DemoTamperRequest(BaseModel):
    event_id: Optional[int] = None


class VaultEventResponse(BaseModel):
    id: int
    device_id: int
    event_type: str
    payload_json: str
    event_timestamp_iso: str
    prev_hash: str
    current_hash: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class LinkedCertificateSummary(BaseModel):
    cert_code: str
    controller_name: str
    health_grade: str
    health_score: int
    left_drift_pct: float
    right_drift_pct: float
    issued_at_iso: str


class PublicSerialCheckResponse(BaseModel):
    found: bool
    serial_number: str
    device_type: Optional[str] = None
    model_name: Optional[str] = None
    status: Optional[str] = None
    owner_masked: Optional[str] = None
    purchase_date: Optional[str] = None
    warranty_expiry: Optional[str] = None
    warranty_active: bool = False
    chain_verified: bool = True
    incident_notes: Optional[str] = None
    police_report_ref: Optional[str] = None
    linked_certificates: list[LinkedCertificateSummary] = []
    events: list[VaultEventResponse] = []


class VaultDeviceResponse(BaseModel):
    id: int
    serial_number: str
    owner_id: int
    device_type: str
    model_name: str
    status: str
    purchase_date: str
    warranty_expiry: str
    incident_notes: str
    police_report_ref: str
    created_at: datetime
    updated_at: datetime
    events: list[VaultEventResponse] = []
    pending_transfer: Optional[dict[str, Any]] = None

    model_config = ConfigDict(from_attributes=True)


class TransferInitiateResponse(BaseModel):
    transfer_id: int
    serial_number: str
    buyer_email: str
    buyer_name: str
    expires_at: datetime
    demo_otp: str


class ChainBlockStatus(BaseModel):
    event_id: int
    device_id: int
    device_serial: str
    event_type: str
    event_timestamp_iso: str
    prev_hash: str
    expected_prev_hash: str
    stored_hash: str
    recomputed_hash: str
    is_valid: bool
    reason: Optional[str] = None
    payload_preview: str


class TamperedEventDetail(BaseModel):
    event_id: int
    device_serial: str
    event_type: str
    reason: str
    expected_hash: str
    stored_hash: str
    expected_prev_hash: str
    stored_prev_hash: str


class ChainVerificationResponse(BaseModel):
    is_valid: bool
    total_events_checked: int
    valid_events_count: int
    broken_count: int
    tampered_events: list[TamperedEventDetail]
    blocks: list[ChainBlockStatus]
