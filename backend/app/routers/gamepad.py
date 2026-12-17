from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.audit import log_audit_event
from app.core.rbac import get_client_ip, get_current_user, get_optional_user
from app.database import get_db
from app.models.gamepad import GamepadCertificate
from app.models.user import User
from app.models.vault import ConsoleVaultDevice
from app.routers.vault import mask_email
from app.schemas.gamepad import GamepadCertificateCreateRequest, GamepadCertificateResponse
from app.schemas.trade_in import TradeInEstimateRequest, TradeInQuoteResponse
from app.services.gamepad_service import (
    GRADE_TO_CONDITION,
    compute_boosted_trade_in,
    issue_gamepad_certificate,
    parse_advanced_metrics,
    resolve_tradein_controller_model,
)
from app.services.tradein_service import compute_tradein_estimate

router = APIRouter(prefix="/gamepad", tags=["Live Gamepad Hardware Diagnostics Lab"])


def _serialize_cert(db: Session, cert: GamepadCertificate) -> GamepadCertificateResponse:
    issuer = db.query(User).filter(User.id == cert.issuer_id).first()
    linked_status = None
    if cert.linked_serial_number:
        dev = (
            db.query(ConsoleVaultDevice)
            .filter(ConsoleVaultDevice.serial_number == cert.linked_serial_number)
            .first()
        )
        linked_status = dev.status if dev else None

    return GamepadCertificateResponse(
        id=cert.id,
        cert_code=cert.cert_code,
        issuer_id=cert.issuer_id,
        issuer_masked=mask_email(issuer.email) if issuer else "verified-tester",
        linked_serial_number=cert.linked_serial_number,
        linked_device_status=linked_status,
        controller_name=cert.controller_name,
        connection_type=cert.connection_type,
        left_drift_pct=cert.left_drift_pct,
        right_drift_pct=cert.right_drift_pct,
        l2_max_pressure=cert.l2_max_pressure,
        r2_max_pressure=cert.r2_max_pressure,
        buttons_tested_count=cert.buttons_tested_count,
        total_buttons_count=cert.total_buttons_count,
        polling_rate_hz=cert.polling_rate_hz,
        health_grade=cert.health_grade,
        health_score=cert.health_score,
        is_simulated=cert.is_simulated,
        telemetry_json=cert.telemetry_json,
        verification_hash=cert.verification_hash,
        issued_at_iso=cert.issued_at_iso,
        issued_at=cert.issued_at,
        advanced_metrics=parse_advanced_metrics(cert),
        boosted_trade_in=compute_boosted_trade_in(cert),
    )


@router.post("/certificates", response_model=GamepadCertificateResponse, status_code=status.HTTP_201_CREATED)
def create_gamepad_certificate(
    payload: GamepadCertificateCreateRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Issue an official hardware diagnostic certificate and optionally link it to a Vault serial."""
    cert = issue_gamepad_certificate(
        db,
        issuer=current_user,
        controller_name=payload.controller_name,
        connection_type=payload.connection_type,
        left_drift_pct=payload.left_drift_pct,
        right_drift_pct=payload.right_drift_pct,
        l2_max_pressure=payload.l2_max_pressure,
        r2_max_pressure=payload.r2_max_pressure,
        buttons_tested_count=payload.buttons_tested_count,
        total_buttons_count=payload.total_buttons_count,
        polling_rate_hz=payload.polling_rate_hz,
        is_simulated=payload.is_simulated,
        linked_serial_number=payload.linked_serial_number,
        telemetry_dict=payload.telemetry_json,
        advanced_metrics={
            "left_circularity_error_pct": payload.left_circularity_error_pct,
            "right_circularity_error_pct": payload.right_circularity_error_pct,
            "l2_linearity_pct": payload.l2_linearity_pct,
            "r2_linearity_pct": payload.r2_linearity_pct,
            "avg_input_latency_ms": payload.avg_input_latency_ms,
            "haptics_passed": payload.haptics_passed,
        },
        auto_register_vault=payload.auto_register_vault,
    )

    log_audit_event(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        action="GAMEPAD_CERT_ISSUED",
        entity_type="gamepad_certificate",
        entity_id=cert.cert_code,
        details={
            "health_grade": cert.health_grade,
            "health_score": cert.health_score,
            "linked_serial_number": cert.linked_serial_number,
            "is_simulated": cert.is_simulated,
        },
        ip_address=get_client_ip(request),
    )

    return _serialize_cert(db, cert)


@router.get("/certificates/{cert_code}", response_model=GamepadCertificateResponse)
def get_public_certificate(cert_code: str, db: Session = Depends(get_db)):
    """Publicly verify an official Gamepad Diagnostic Certificate via cert_code or QR scan."""
    code = cert_code.strip().upper()
    cert = db.query(GamepadCertificate).filter(GamepadCertificate.cert_code == code).first()
    if not cert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Diagnostic certificate '{code}' was not found.",
        )
    return _serialize_cert(db, cert)


@router.get("/my-certificates", response_model=list[GamepadCertificateResponse])
def list_my_certificates(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all gamepad diagnostic certificates issued by the authenticated user."""
    certs = (
        db.query(GamepadCertificate)
        .filter(GamepadCertificate.issuer_id == current_user.id)
        .order_by(GamepadCertificate.id.desc())
        .all()
    )
    return [_serialize_cert(db, c) for c in certs]


@router.post("/certificates/{cert_code}/claim-trade-in", response_model=TradeInQuoteResponse, status_code=status.HTTP_201_CREATED)
def claim_certificate_boosted_trade_in(
    cert_code: str,
    request: Request,
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """One-click convert a verified Gamepad Lab certificate into an active Boosted Trade-In Quote."""
    code = cert_code.strip().upper()
    cert = db.query(GamepadCertificate).filter(GamepadCertificate.cert_code == code).first()
    if not cert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Diagnostic certificate '{code}' was not found.",
        )

    model = resolve_tradein_controller_model(cert.controller_name)
    condition = GRADE_TO_CONDITION.get(cert.health_grade, "GOOD")
    quote = compute_tradein_estimate(
        db,
        payload=TradeInEstimateRequest(
            device_category="CONTROLLER",
            device_model=model,
            condition_grade=condition,
            cert_code=cert.cert_code,
        ),
        user=current_user,
    )
    log_audit_event(
        db,
        actor_id=current_user.id if current_user else cert.issuer_id,
        actor_email=current_user.email if current_user else "guest",
        actor_role=current_user.role if current_user else "public",
        action="BOOSTED_TRADE_IN_CLAIMED",
        entity_type="trade_in_quote",
        entity_id=quote.quote_code,
        details={
            "cert_code": cert.cert_code,
            "health_grade": cert.health_grade,
            "trade_in_value_egp": quote.trade_in_value_egp,
        },
        ip_address=get_client_ip(request),
    )
    return quote
