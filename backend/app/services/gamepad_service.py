import hashlib
import json
import secrets
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.gamepad import GamepadCertificate
from app.models.user import User
from app.models.vault import ConsoleVaultDevice
from app.services.hash_chain import append_vault_event, utc_iso_now


def compute_gamepad_health(
    *,
    left_drift_pct: float,
    right_drift_pct: float,
    l2_max_pressure: float,
    r2_max_pressure: float,
    buttons_tested_count: int,
    total_buttons_count: int,
) -> tuple[str, int]:
    """Compute hardware health score (0-100) and diagnostic grade (A, B, C, FAIL)."""
    max_drift = max(left_drift_pct, right_drift_pct)
    min_drift = min(left_drift_pct, right_drift_pct)
    min_trigger = min(l2_max_pressure, r2_max_pressure)
    btn_ratio = min(1.0, buttons_tested_count / max(1, total_buttons_count))

    penalty = (max_drift * 3.5) + (min_drift * 1.0)
    if min_trigger < 95.0:
        penalty += (95.0 - min_trigger) * 0.6
    if btn_ratio < 1.0:
        penalty += (1.0 - btn_ratio) * 25.0

    score = int(round(max(0.0, min(100.0, 100.0 - penalty))))

    if max_drift > 10.0 or min_trigger < 55.0 or score < 55:
        grade = "FAIL"
    elif score >= 88 and max_drift <= 5.0 and min_trigger >= 90.0:
        grade = "A"
    elif score >= 72 and max_drift <= 8.0:
        grade = "B"
    else:
        grade = "C"

    return grade, score


def compute_certificate_hash(
    *,
    cert_code: str,
    controller_name: str,
    health_grade: str,
    health_score: int,
    left_drift_pct: float,
    right_drift_pct: float,
    issued_at_iso: str,
) -> str:
    """Generate a deterministic SHA-256 verification digest for a hardware certificate."""
    preimage = (
        f"{cert_code}|{controller_name}|{health_grade}|{health_score}|"
        f"{left_drift_pct:.2f}|{right_drift_pct:.2f}|{issued_at_iso}"
    )
    return hashlib.sha256(preimage.encode("utf-8")).hexdigest()


def generate_cert_code(db: Session) -> str:
    """Generate a unique PG-CERT-XXXXXX identifier."""
    for _ in range(10):
        candidate = f"PG-CERT-{secrets.token_hex(3).upper()}"
        exists = db.query(GamepadCertificate.id).filter(GamepadCertificate.cert_code == candidate).first()
        if not exists:
            return candidate
    raise RuntimeError("Failed to generate unique certificate code.")


def issue_gamepad_certificate(
    db: Session,
    *,
    issuer: User,
    controller_name: str,
    connection_type: str,
    left_drift_pct: float,
    right_drift_pct: float,
    l2_max_pressure: float,
    r2_max_pressure: float,
    buttons_tested_count: int,
    total_buttons_count: int,
    polling_rate_hz: float,
    is_simulated: bool,
    linked_serial_number: Optional[str],
    telemetry_dict: dict,
    forced_cert_code: Optional[str] = None,
) -> GamepadCertificate:
    """Compute grade, persist certificate, and optionally append GAMEPAD_LINKED to Serial Vault."""
    normalized_serial = linked_serial_number.strip().upper() if linked_serial_number else None
    linked_device = None
    if normalized_serial:
        linked_device = (
            db.query(ConsoleVaultDevice)
            .filter(ConsoleVaultDevice.serial_number == normalized_serial)
            .first()
        )
        if not linked_device:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Linked vault serial '{normalized_serial}' was not found.",
            )
        if linked_device.owner_id != issuer.id and issuer.role != "super_admin":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only link diagnostic certificates to hardware you own in the Serial Vault.",
            )

    grade, score = compute_gamepad_health(
        left_drift_pct=left_drift_pct,
        right_drift_pct=right_drift_pct,
        l2_max_pressure=l2_max_pressure,
        r2_max_pressure=r2_max_pressure,
        buttons_tested_count=buttons_tested_count,
        total_buttons_count=total_buttons_count,
    )

    cert_code = forced_cert_code or generate_cert_code(db)
    issued_at_iso = utc_iso_now()
    verification_hash = compute_certificate_hash(
        cert_code=cert_code,
        controller_name=controller_name.strip(),
        health_grade=grade,
        health_score=score,
        left_drift_pct=left_drift_pct,
        right_drift_pct=right_drift_pct,
        issued_at_iso=issued_at_iso,
    )

    cert = GamepadCertificate(
        cert_code=cert_code,
        issuer_id=issuer.id,
        linked_serial_number=normalized_serial,
        controller_name=controller_name.strip(),
        connection_type=connection_type.strip(),
        left_drift_pct=round(left_drift_pct, 2),
        right_drift_pct=round(right_drift_pct, 2),
        l2_max_pressure=round(l2_max_pressure, 1),
        r2_max_pressure=round(r2_max_pressure, 1),
        buttons_tested_count=buttons_tested_count,
        total_buttons_count=total_buttons_count,
        polling_rate_hz=round(polling_rate_hz, 1),
        health_grade=grade,
        health_score=score,
        is_simulated=is_simulated,
        telemetry_json=json.dumps(telemetry_dict or {}, sort_keys=True),
        verification_hash=verification_hash,
        issued_at_iso=issued_at_iso,
    )
    db.add(cert)
    db.commit()
    db.refresh(cert)

    if linked_device is not None:
        append_vault_event(
            db,
            device_id=linked_device.id,
            actor_id=issuer.id,
            event_type="GAMEPAD_LINKED",
            payload_dict={
                "cert_code": cert.cert_code,
                "controller_name": cert.controller_name,
                "health_grade": cert.health_grade,
                "health_score": cert.health_score,
                "left_drift_pct": cert.left_drift_pct,
                "right_drift_pct": cert.right_drift_pct,
                "verification_hash": cert.verification_hash,
            },
        )

    return cert
