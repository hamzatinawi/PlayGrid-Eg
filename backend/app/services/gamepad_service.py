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
    circularity_error_pct: Optional[float] = None,
    avg_input_latency_ms: Optional[float] = None,
) -> tuple[str, int]:
    """Compute hardware health score (0-100) and diagnostic grade (A, B, C, FAIL).

    Optional v2.1 Hardware Lab metrics add proportional penalties only when supplied:
    stick circularity error above 15% and average input latency above 20 ms.
    """
    max_drift = max(left_drift_pct, right_drift_pct)
    min_drift = min(left_drift_pct, right_drift_pct)
    min_trigger = min(l2_max_pressure, r2_max_pressure)
    btn_ratio = min(1.0, buttons_tested_count / max(1, total_buttons_count))

    penalty = (max_drift * 3.5) + (min_drift * 1.0)
    if min_trigger < 95.0:
        penalty += (95.0 - min_trigger) * 0.6
    if btn_ratio < 1.0:
        penalty += (1.0 - btn_ratio) * 25.0
    if circularity_error_pct is not None and circularity_error_pct > 15.0:
        penalty += (circularity_error_pct - 15.0) * 0.5
    if avg_input_latency_ms is not None and avg_input_latency_ms > 20.0:
        penalty += min(20.0, (avg_input_latency_ms - 20.0) * 0.3)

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
    advanced_metrics: Optional[dict] = None,
    auto_register_vault: bool = False,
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
    elif auto_register_vault:
        # Auto-create a verified controller passport in the user's Serial Vault so 1-click cert
        # generation lands directly in My Vault with a full SHA-256 hash-chain record.
        for _ in range(10):
            candidate_serial = f"PGV-PAD-{secrets.token_hex(3).upper()}"
            if not db.query(ConsoleVaultDevice.id).filter(ConsoleVaultDevice.serial_number == candidate_serial).first():
                normalized_serial = candidate_serial
                break
        if normalized_serial:
            today_str = utc_iso_now()[:10]
            linked_device = ConsoleVaultDevice(
                serial_number=normalized_serial,
                owner_id=issuer.id,
                device_type="DualSense" if "dualsense" in controller_name.lower() else "Controller",
                model_name=controller_name.strip()[:140],
                status="CLEAN",
                purchase_date=today_str,
                warranty_expiry="2028-01-01",
            )
            db.add(linked_device)
            db.commit()
            db.refresh(linked_device)
            append_vault_event(
                db,
                device_id=linked_device.id,
                actor_id=issuer.id,
                event_type="REGISTERED",
                payload_dict={
                    "serial_number": linked_device.serial_number,
                    "model": linked_device.model_name,
                    "source": "Hardware Diagnostic Lab Auto-Vault",
                    "status": "CLEAN",
                },
            )

    advanced = {k: v for k, v in (advanced_metrics or {}).items() if v is not None}
    circ_values = [
        v for v in (advanced.get("left_circularity_error_pct"), advanced.get("right_circularity_error_pct")) if v is not None
    ]
    grade, score = compute_gamepad_health(
        left_drift_pct=left_drift_pct,
        right_drift_pct=right_drift_pct,
        l2_max_pressure=l2_max_pressure,
        r2_max_pressure=r2_max_pressure,
        buttons_tested_count=buttons_tested_count,
        total_buttons_count=total_buttons_count,
        circularity_error_pct=max(circ_values) if circ_values else None,
        avg_input_latency_ms=advanced.get("avg_input_latency_ms"),
    )
    telemetry = dict(telemetry_dict or {})
    if advanced:
        telemetry["advanced_metrics"] = advanced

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
        telemetry_json=json.dumps(telemetry, sort_keys=True),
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


# ---------------------------------------------------------------------------
# v2.1 — Boosted Trade-In valuation derived from a verified diagnostic certificate
# ---------------------------------------------------------------------------

GRADE_TO_CONDITION = {"A": "MINT", "B": "GOOD", "C": "FAIR", "FAIL": "FAIR"}


def resolve_tradein_controller_model(controller_name: str) -> str:
    """Map a Web Gamepad API controller id onto the closest Egyptian trade-in catalog model."""
    name = (controller_name or "").lower()
    if "edge" in name:
        return "DualSense Edge Wireless Pro"
    if "dualshock" in name or "ps4" in name or "054c-05c4" in name or "054c-09cc" in name:
        return "DualShock 4 Wireless Controller (PS4)"
    return "DualSense Wireless Controller (PS5)"


def compute_boosted_trade_in(cert: GamepadCertificate) -> dict:
    """Instant trade-in offer: verified grade sets condition *and* applies the Gamepad Lab bonus."""
    from app.services.tradein_service import CERT_BONUS_MULTIPLIERS, CONDITION_MULTIPLIERS, TRADEIN_BASE_VALUES

    model = resolve_tradein_controller_model(cert.controller_name)
    base = TRADEIN_BASE_VALUES[("CONTROLLER", model)]
    condition = GRADE_TO_CONDITION.get(cert.health_grade, "FAIR")
    standard = round(base * CONDITION_MULTIPLIERS["GOOD"], 2)  # unverified walk-in assumption
    boosted = round(base * CONDITION_MULTIPLIERS[condition] * CERT_BONUS_MULTIPLIERS.get(cert.health_grade, 1.0), 2)
    eligible = cert.health_grade != "FAIL"
    boost = round(boosted - standard, 2)
    if eligible and boost > 0:
        label = f"Verified Grade {cert.health_grade}: +{boost:,.0f} EGP over an unverified walk-in quote"
    elif eligible:
        label = f"Verified Grade {cert.health_grade}: standard valuation"
    else:
        label = "Failed diagnostics: repair deduction applied (drift / trigger fault)"
    return {
        "eligible": eligible,
        "device_model": model,
        "condition_grade": condition,
        "base_value_egp": base,
        "standard_value_egp": standard,
        "boosted_value_egp": boosted,
        "boost_egp": boost,
        "boost_pct": round((boost / standard) * 100, 1) if standard else 0.0,
        "label": label,
    }


def parse_advanced_metrics(cert: GamepadCertificate) -> dict:
    try:
        return dict(json.loads(cert.telemetry_json or "{}").get("advanced_metrics") or {})
    except (ValueError, AttributeError):
        return {}
