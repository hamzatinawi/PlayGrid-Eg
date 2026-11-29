from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.audit import log_audit_event
from app.core.rbac import get_client_ip, get_current_user, require_roles
from app.database import get_db
from app.models.gamepad import GamepadCertificate
from app.models.user import User
from app.models.vault import ConsoleVaultDevice, OwnershipTransferOTP
from app.schemas.vault import (
    ChainVerificationResponse,
    DemoTamperRequest,
    LinkedCertificateSummary,
    MaintenanceLogRequest,
    PublicSerialCheckResponse,
    RecoverDeviceRequest,
    ReportStolenRequest,
    TransferConfirmRequest,
    TransferInitiateRequest,
    TransferInitiateResponse,
    VaultDeviceResponse,
    VaultEventResponse,
    VaultRegisterRequest,
)
from app.services.hash_chain import (
    append_vault_event,
    restore_tampered_events,
    simulate_raw_sql_tamper,
    verify_full_chain,
)
from app.services.otp_service import create_transfer_otp, verify_and_consume_otp

router = APIRouter(prefix="/vault", tags=["Console Serial Vault & Hash Chain"])


def mask_email(email: str) -> str:
    if "@" not in email:
        return "***"
    local, domain = email.split("@", 1)
    prefix = local[:2] if len(local) >= 2 else local[:1]
    return f"{prefix}***@{domain}"


def is_warranty_active(warranty_expiry: str) -> bool:
    if not warranty_expiry:
        return False
    try:
        return date.fromisoformat(warranty_expiry[:10]) >= date.today()
    except ValueError:
        return False


def normalize_serial(serial_number: str) -> str:
    return serial_number.strip().upper()


def _get_device_or_404(db: Session, serial_number: str) -> ConsoleVaultDevice:
    norm = normalize_serial(serial_number)
    device = db.query(ConsoleVaultDevice).filter(ConsoleVaultDevice.serial_number == norm).first()
    if not device:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Serial '{norm}' is not registered in the PlayGrid Vault.",
        )
    return device


def _serialize_device(db: Session, device: ConsoleVaultDevice) -> VaultDeviceResponse:
    pending = (
        db.query(OwnershipTransferOTP)
        .filter(
            OwnershipTransferOTP.device_id == device.id,
            OwnershipTransferOTP.is_used.is_(False),
        )
        .order_by(OwnershipTransferOTP.id.desc())
        .first()
    )
    pending_info = None
    if pending:
        buyer = db.query(User).filter(User.id == pending.buyer_id).first()
        pending_info = {
            "transfer_id": pending.id,
            "buyer_email": buyer.email if buyer else "",
            "expires_at": pending.expires_at.isoformat(),
        }
    return VaultDeviceResponse(
        id=device.id,
        serial_number=device.serial_number,
        owner_id=device.owner_id,
        device_type=device.device_type,
        model_name=device.model_name,
        status=device.status,
        purchase_date=device.purchase_date,
        warranty_expiry=device.warranty_expiry,
        incident_notes=device.incident_notes,
        police_report_ref=device.police_report_ref,
        created_at=device.created_at,
        updated_at=device.updated_at,
        events=[VaultEventResponse.model_validate(e) for e in device.events],
        pending_transfer=pending_info,
    )


@router.post("/register", response_model=VaultDeviceResponse, status_code=status.HTTP_201_CREATED)
def register_device(
    payload: VaultRegisterRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Register a console or controller serial number and create its initial hash-chained event."""
    serial = normalize_serial(payload.serial_number)
    existing = db.query(ConsoleVaultDevice).filter(ConsoleVaultDevice.serial_number == serial).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Serial number '{serial}' is already registered in the vault.",
        )

    device = ConsoleVaultDevice(
        serial_number=serial,
        owner_id=current_user.id,
        device_type=payload.device_type.strip(),
        model_name=payload.model_name.strip(),
        status="CLEAN",
        purchase_date=payload.purchase_date.strip(),
        warranty_expiry=payload.warranty_expiry.strip(),
    )
    db.add(device)
    db.commit()
    db.refresh(device)

    append_vault_event(
        db,
        device_id=device.id,
        actor_id=current_user.id,
        event_type="REGISTERED",
        payload_dict={
            "serial_number": serial,
            "device_type": device.device_type,
            "model_name": device.model_name,
            "owner_id": current_user.id,
            "status": "CLEAN",
        },
    )

    log_audit_event(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        action="VAULT_DEVICE_REGISTERED",
        entity_type="vault_device",
        entity_id=serial,
        details={"device_type": device.device_type, "model_name": device.model_name},
        ip_address=get_client_ip(request),
    )

    db.refresh(device)
    return _serialize_device(db, device)


@router.get("/public/check/{serial_number}", response_model=PublicSerialCheckResponse)
def public_serial_check(serial_number: str, db: Session = Depends(get_db)):
    """Publicly verify a hardware serial number, theft status, warranty, and hash-chain passport."""
    serial = normalize_serial(serial_number)
    device = db.query(ConsoleVaultDevice).filter(ConsoleVaultDevice.serial_number == serial).first()
    if not device:
        return PublicSerialCheckResponse(found=False, serial_number=serial, chain_verified=True)

    owner = db.query(User).filter(User.id == device.owner_id).first()
    chain_report = verify_full_chain(db)
    device_event_ids = {e.id for e in device.events}
    compromised_for_device = any(
        t["event_id"] in device_event_ids for t in chain_report["tampered_events"]
    )
    chain_verified = chain_report["is_valid"] and not compromised_for_device

    certs = (
        db.query(GamepadCertificate)
        .filter(GamepadCertificate.linked_serial_number == serial)
        .order_by(GamepadCertificate.id.desc())
        .all()
    )

    return PublicSerialCheckResponse(
        found=True,
        serial_number=device.serial_number,
        device_type=device.device_type,
        model_name=device.model_name,
        status=device.status,
        owner_masked=mask_email(owner.email) if owner else "verified-owner",
        purchase_date=device.purchase_date,
        warranty_expiry=device.warranty_expiry,
        warranty_active=is_warranty_active(device.warranty_expiry),
        chain_verified=chain_verified,
        incident_notes=device.incident_notes if device.status == "FLAGGED_STOLEN" else None,
        police_report_ref=device.police_report_ref if device.status == "FLAGGED_STOLEN" else None,
        linked_certificates=[
            LinkedCertificateSummary(
                cert_code=c.cert_code,
                controller_name=c.controller_name,
                health_grade=c.health_grade,
                health_score=c.health_score,
                left_drift_pct=c.left_drift_pct,
                right_drift_pct=c.right_drift_pct,
                issued_at_iso=c.issued_at_iso,
            )
            for c in certs
        ],
        events=[VaultEventResponse.model_validate(e) for e in device.events],
    )


@router.get("/my-devices", response_model=list[VaultDeviceResponse])
def list_my_devices(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all Serial Vault devices owned by the authenticated user."""
    devices = (
        db.query(ConsoleVaultDevice)
        .filter(ConsoleVaultDevice.owner_id == current_user.id)
        .order_by(ConsoleVaultDevice.id.desc())
        .all()
    )
    return [_serialize_device(db, d) for d in devices]


@router.post("/{serial_number}/maintenance", response_model=VaultDeviceResponse, status_code=status.HTTP_201_CREATED)
def add_maintenance_log(
    serial_number: str,
    payload: MaintenanceLogRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Append a permanent maintenance/service event to an owned device's hash-chained passport."""
    device = _get_device_or_404(db, serial_number)
    if device.owner_id != current_user.id and current_user.role != "super_admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the owner or admin can log maintenance.")

    append_vault_event(
        db,
        device_id=device.id,
        actor_id=current_user.id,
        event_type="MAINTENANCE_LOG",
        payload_dict={
            "service_type": payload.service_type.strip(),
            "technician_notes": payload.technician_notes.strip(),
            "cost_egp": payload.cost_egp,
        },
    )
    log_audit_event(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        action="VAULT_MAINTENANCE_LOGGED",
        entity_type="vault_device",
        entity_id=device.serial_number,
        details={"service_type": payload.service_type},
        ip_address=get_client_ip(request),
    )
    db.refresh(device)
    return _serialize_device(db, device)


@router.post("/{serial_number}/report-stolen", response_model=VaultDeviceResponse)
def report_device_stolen(
    serial_number: str,
    payload: ReportStolenRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Flag a device as FLAGGED_STOLEN and append a chained theft event."""
    device = _get_device_or_404(db, serial_number)
    if device.owner_id != current_user.id and current_user.role != "super_admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the owner or admin can report theft.")

    device.status = "FLAGGED_STOLEN"
    device.incident_notes = payload.incident_notes.strip()
    device.police_report_ref = payload.police_report_ref.strip()
    db.commit()

    append_vault_event(
        db,
        device_id=device.id,
        actor_id=current_user.id,
        event_type="REPORTED_STOLEN",
        payload_dict={
            "status": "FLAGGED_STOLEN",
            "incident_notes": device.incident_notes,
            "police_report_ref": device.police_report_ref,
        },
    )
    log_audit_event(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        action="VAULT_REPORTED_STOLEN",
        entity_type="vault_device",
        entity_id=device.serial_number,
        details={"police_report_ref": device.police_report_ref},
        ip_address=get_client_ip(request),
    )
    db.refresh(device)
    return _serialize_device(db, device)


@router.post("/{serial_number}/recover", response_model=VaultDeviceResponse)
def recover_stolen_device(
    serial_number: str,
    payload: RecoverDeviceRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Restore a flagged device back to CLEAN status and append a RECOVERED block."""
    device = _get_device_or_404(db, serial_number)
    if device.owner_id != current_user.id and current_user.role != "super_admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the owner or admin can mark recovered.")

    device.status = "CLEAN"
    device.incident_notes = ""
    device.police_report_ref = ""
    db.commit()

    append_vault_event(
        db,
        device_id=device.id,
        actor_id=current_user.id,
        event_type="RECOVERED",
        payload_dict={
            "status": "CLEAN",
            "resolution_notes": payload.resolution_notes.strip(),
        },
    )
    log_audit_event(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        action="VAULT_DEVICE_RECOVERED",
        entity_type="vault_device",
        entity_id=device.serial_number,
        details={"resolution_notes": payload.resolution_notes},
        ip_address=get_client_ip(request),
    )
    db.refresh(device)
    return _serialize_device(db, device)


@router.post("/{serial_number}/transfer/initiate", response_model=TransferInitiateResponse)
def initiate_ownership_transfer(
    serial_number: str,
    payload: TransferInitiateRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Initiate a 6-digit OTP ownership transfer to another registered PlayGrid user."""
    device = _get_device_or_404(db, serial_number)
    if device.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the current device owner can initiate transfer.")
    if device.status == "FLAGGED_STOLEN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ownership transfer is blocked because this hardware is flagged as STOLEN.",
        )

    buyer_email = payload.buyer_email.strip().lower()
    buyer = db.query(User).filter(User.email == buyer_email, User.is_active.is_(True)).first()
    if not buyer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"No active user found with email '{buyer_email}'.")
    if buyer.id == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot transfer ownership to yourself.")

    otp_record, demo_otp = create_transfer_otp(db, device=device, seller=current_user, buyer=buyer)
    log_audit_event(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        action="VAULT_TRANSFER_INITIATED",
        entity_type="vault_device",
        entity_id=device.serial_number,
        details={"buyer_email": buyer.email, "transfer_id": otp_record.id},
        ip_address=get_client_ip(request),
    )

    return TransferInitiateResponse(
        transfer_id=otp_record.id,
        serial_number=device.serial_number,
        buyer_email=buyer.email,
        buyer_name=buyer.full_name,
        expires_at=otp_record.expires_at,
        demo_otp=demo_otp,
    )


@router.post("/{serial_number}/transfer/confirm", response_model=VaultDeviceResponse)
def confirm_ownership_transfer(
    serial_number: str,
    payload: TransferConfirmRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Verify the 6-digit OTP and atomically transfer hardware ownership with a chained ledger block."""
    device = _get_device_or_404(db, serial_number)
    if device.status == "FLAGGED_STOLEN":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot transfer a stolen device.")

    active_otp = (
        db.query(OwnershipTransferOTP)
        .filter(
            OwnershipTransferOTP.device_id == device.id,
            OwnershipTransferOTP.is_used.is_(False),
        )
        .order_by(OwnershipTransferOTP.id.desc())
        .first()
    )
    if not active_otp:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No active transfer request found.")
    if current_user.id not in (active_otp.seller_id, active_otp.buyer_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the seller or designated buyer can confirm transfer.")

    consumed = verify_and_consume_otp(db, device=device, otp_code=payload.otp_code)

    previous_owner_id = device.owner_id
    buyer = db.query(User).filter(User.id == consumed.buyer_id).first()
    device.owner_id = consumed.buyer_id
    db.commit()

    append_vault_event(
        db,
        device_id=device.id,
        actor_id=current_user.id,
        event_type="OWNERSHIP_TRANSFERRED",
        payload_dict={
            "from_owner_id": previous_owner_id,
            "to_owner_id": consumed.buyer_id,
            "to_owner_masked": mask_email(buyer.email) if buyer else "buyer",
            "otp_transfer_id": consumed.id,
        },
    )
    log_audit_event(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        action="VAULT_OWNERSHIP_TRANSFERRED",
        entity_type="vault_device",
        entity_id=device.serial_number,
        details={"from_owner_id": previous_owner_id, "to_owner_id": consumed.buyer_id},
        ip_address=get_client_ip(request),
    )

    db.refresh(device)
    return _serialize_device(db, device)


@router.get("/admin/verify-integrity", response_model=ChainVerificationResponse)
def admin_verify_integrity(
    request: Request,
    current_user: User = Depends(require_roles("super_admin")),
    db: Session = Depends(get_db),
):
    """Verify every SHA-256 block and chain link across the entire Serial Vault ledger (Super Admin)."""
    report = verify_full_chain(db)
    log_audit_event(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        action="CHAIN_INTEGRITY_AUDIT" if report["is_valid"] else "CHAIN_INTEGRITY_FAILED",
        entity_type="vault_ledger",
        entity_id="global-chain",
        details={
            "is_valid": report["is_valid"],
            "total_events_checked": report["total_events_checked"],
            "broken_count": report["broken_count"],
        },
        ip_address=get_client_ip(request),
    )
    return ChainVerificationResponse(**report)


@router.post("/admin/demo-tamper")
def admin_demo_tamper(
    request: Request,
    payload: DemoTamperRequest = DemoTamperRequest(),
    current_user: User = Depends(require_roles("super_admin")),
    db: Session = Depends(get_db),
):
    """Simulate a raw SQL tampering attack on a vault_events row for live security demonstration."""
    try:
        tampered = simulate_raw_sql_tamper(db, target_event_id=payload.event_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    log_audit_event(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        action="DEMO_TAMPER_SIMULATED",
        entity_type="vault_event",
        entity_id=str(tampered.id),
        details={"event_type": tampered.event_type, "device_id": tampered.device_id},
        ip_address=get_client_ip(request),
    )
    return {
        "message": f"Simulated raw SQL tamper injected on VaultEvent #{tampered.id} ({tampered.event_type}).",
        "tampered_event_id": tampered.id,
    }


@router.post("/admin/demo-restore")
def admin_demo_restore(
    request: Request,
    current_user: User = Depends(require_roles("super_admin")),
    db: Session = Depends(get_db),
):
    """Restore any demo-tampered vault_events back to their original authentic payloads."""
    count = restore_tampered_events(db)
    log_audit_event(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        action="DEMO_TAMPER_RESTORED",
        entity_type="vault_ledger",
        entity_id="global-chain",
        details={"restored_events_count": count},
        ip_address=get_client_ip(request),
    )
    return {
        "message": f"Restored {count} tampered vault event(s) back to authentic hash state.",
        "restored_count": count,
    }
