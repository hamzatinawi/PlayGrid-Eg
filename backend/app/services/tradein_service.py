import secrets
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.commerce import Product
from app.models.gamepad import GamepadCertificate
from app.models.trade_in import TradeInQuote
from app.models.user import User
from app.models.vault import ConsoleVaultDevice
from app.schemas.trade_in import (
    TradeInCatalogItem,
    TradeInCatalogResponse,
    TradeInCertMetrics,
    TradeInEstimateRequest,
    TradeInQuoteResponse,
)

TRADEIN_BASE_VALUES: dict[tuple[str, str], float] = {
    ("CONSOLE", "PlayStation 5 Disc / Slim 1TB"): 17500.0,
    ("CONSOLE", "PlayStation 5 Digital Edition"): 15000.0,
    ("CONSOLE", "PlayStation 4 Pro 1TB"): 9000.0,
    ("CONSOLE", "PlayStation 4 Slim 500GB"): 6800.0,
    ("CONTROLLER", "DualSense Edge Wireless Pro"): 4400.0,
    ("CONTROLLER", "DualSense Wireless Controller (PS5)"): 2150.0,
    ("CONTROLLER", "DualShock 4 Wireless Controller (PS4)"): 1250.0,
    ("GAME_DISC", "PS5 AAA Recent Release (2024-2026 Disc)"): 1350.0,
    ("GAME_DISC", "PS5 Standard Title Disc"): 950.0,
    ("GAME_DISC", "PS4 Classic Title Disc"): 550.0,
}

CONDITION_MULTIPLIERS: dict[str, float] = {
    "MINT": 1.00,
    "GOOD": 0.85,
    "FAIR": 0.68,
}

CERT_BONUS_MULTIPLIERS: dict[str, float] = {
    "A": 1.15,
    "B": 1.08,
    "C": 1.00,
    "FAIL": 0.70,
}


def get_tradein_catalog() -> TradeInCatalogResponse:
    """Return supported Egyptian trade-in device valuations and condition/cert multipliers."""
    return TradeInCatalogResponse(
        models=[
            TradeInCatalogItem(device_category=cat, device_model=model, base_value_egp=val)
            for (cat, model), val in TRADEIN_BASE_VALUES.items()
        ],
        condition_multipliers=CONDITION_MULTIPLIERS,
        cert_bonus_multipliers=CERT_BONUS_MULTIPLIERS,
    )


def _generate_quote_code(db: Session) -> str:
    for _ in range(10):
        candidate = f"PG-TRD-{secrets.token_hex(3).upper()}"
        if not db.query(TradeInQuote.id).filter(TradeInQuote.quote_code == candidate).first():
            return candidate
    raise RuntimeError("Could not generate unique trade-in quote code.")


def _cert_bonus_label(grade: str, mult: float) -> str:
    if mult > 1.0:
        pct = round((mult - 1.0) * 100)
        return f"+{pct}% Verified Grade {grade} Bonus"
    if mult < 1.0:
        pct = round((1.0 - mult) * 100)
        return f"-{pct}% Drift/Trigger Repair Deduction (Grade {grade})"
    return f"Standard Grade {grade} Valuation"


def compute_tradein_estimate(
    db: Session,
    *,
    payload: TradeInEstimateRequest,
    user: Optional[User] = None,
) -> TradeInQuoteResponse:
    """Calculate instant EGP trade-in value, pull Gamepad Lab certificate bonus if supplied, and persist quote."""
    cat = payload.device_category.strip().upper()
    model = payload.device_model.strip()
    grade_cond = payload.condition_grade.strip().upper()

    if grade_cond not in CONDITION_MULTIPLIERS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Condition grade must be MINT, GOOD, or FAIR.",
        )

    base_val = TRADEIN_BASE_VALUES.get((cat, model))
    if base_val is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported trade-in model '{model}' for category '{cat}'.",
        )

    cond_mult = CONDITION_MULTIPLIERS[grade_cond]
    cert_mult = 1.0
    cert_metrics: Optional[TradeInCertMetrics] = None
    clean_cert_code = payload.cert_code.strip().upper() if payload.cert_code and payload.cert_code.strip() else None

    if clean_cert_code:
        cert = db.query(GamepadCertificate).filter(GamepadCertificate.cert_code == clean_cert_code).first()
        if not cert:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Gamepad Lab certificate '{clean_cert_code}' was not found.",
            )
        if cert.linked_serial_number:
            vault_dev = (
                db.query(ConsoleVaultDevice)
                .filter(ConsoleVaultDevice.serial_number == cert.linked_serial_number)
                .first()
            )
            if vault_dev and vault_dev.status == "FLAGGED_STOLEN":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Trade-in blocked: hardware linked to this certificate is flagged STOLEN in Serial Vault.",
                )

        cert_mult = CERT_BONUS_MULTIPLIERS.get(cert.health_grade, 1.0)
        max_drift = round(max(cert.left_drift_pct, cert.right_drift_pct), 2)
        cert_metrics = TradeInCertMetrics(
            cert_code=cert.cert_code,
            controller_name=cert.controller_name,
            health_grade=cert.health_grade,
            health_score=cert.health_score,
            left_drift_pct=cert.left_drift_pct,
            right_drift_pct=cert.right_drift_pct,
            max_drift_pct=max_drift,
            l2_max_pressure=cert.l2_max_pressure,
            r2_max_pressure=cert.r2_max_pressure,
            linked_serial_number=cert.linked_serial_number,
            bonus_label=_cert_bonus_label(cert.health_grade, cert_mult),
        )

    target_title: Optional[str] = None
    target_price = float(payload.target_price_egp or 0.0)
    if payload.target_product_id is not None:
        product = db.query(Product).filter(Product.id == payload.target_product_id).first()
        if not product:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target product not found.")
        target_title = product.title
        target_price = product.price_egp

    trade_in_value = round(base_val * cond_mult * cert_mult, 2)
    net_payable = round(max(0.0, target_price - trade_in_value), 2)

    quote = TradeInQuote(
        quote_code=_generate_quote_code(db),
        user_id=user.id if user else None,
        target_product_id=payload.target_product_id,
        device_category=cat,
        device_model=model,
        condition_grade=grade_cond,
        cert_code=cert_metrics.cert_code if cert_metrics else None,
        cert_health_grade=cert_metrics.health_grade if cert_metrics else None,
        cert_max_drift_pct=cert_metrics.max_drift_pct if cert_metrics else None,
        base_value_egp=base_val,
        condition_multiplier=cond_mult,
        cert_bonus_multiplier=cert_mult,
        trade_in_value_egp=trade_in_value,
        target_price_egp=round(target_price, 2),
        net_payable_egp=net_payable,
        status="QUOTED",
    )
    db.add(quote)
    db.commit()
    db.refresh(quote)

    return TradeInQuoteResponse(
        id=quote.id,
        quote_code=quote.quote_code,
        device_category=quote.device_category,
        device_model=quote.device_model,
        condition_grade=quote.condition_grade,
        base_value_egp=quote.base_value_egp,
        condition_multiplier=quote.condition_multiplier,
        cert_bonus_multiplier=quote.cert_bonus_multiplier,
        trade_in_value_egp=quote.trade_in_value_egp,
        target_product_id=quote.target_product_id,
        target_product_title=target_title,
        target_price_egp=quote.target_price_egp,
        net_payable_egp=quote.net_payable_egp,
        cert_metrics=cert_metrics,
        status=quote.status,
        order_id=quote.order_id,
        admin_notes=quote.admin_notes or "",
        reviewed_at=quote.reviewed_at,
        created_at=quote.created_at,
    )


def get_tradein_quote(db: Session, quote_code: str) -> TradeInQuoteResponse:
    """Retrieve a saved trade-in valuation quote by quote_code."""
    clean = quote_code.strip().upper()
    quote = db.query(TradeInQuote).filter(TradeInQuote.quote_code == clean).first()
    if not quote:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Quote '{clean}' not found.")

    target_title = None
    if quote.target_product_id:
        prod = db.query(Product).filter(Product.id == quote.target_product_id).first()
        target_title = prod.title if prod else None

    cert_metrics = None
    if quote.cert_code:
        cert = db.query(GamepadCertificate).filter(GamepadCertificate.cert_code == quote.cert_code).first()
        if cert:
            cert_metrics = TradeInCertMetrics(
                cert_code=cert.cert_code,
                controller_name=cert.controller_name,
                health_grade=cert.health_grade,
                health_score=cert.health_score,
                left_drift_pct=cert.left_drift_pct,
                right_drift_pct=cert.right_drift_pct,
                max_drift_pct=round(max(cert.left_drift_pct, cert.right_drift_pct), 2),
                l2_max_pressure=cert.l2_max_pressure,
                r2_max_pressure=cert.r2_max_pressure,
                linked_serial_number=cert.linked_serial_number,
                bonus_label=_cert_bonus_label(cert.health_grade, quote.cert_bonus_multiplier),
            )

    return TradeInQuoteResponse(
        id=quote.id,
        quote_code=quote.quote_code,
        device_category=quote.device_category,
        device_model=quote.device_model,
        condition_grade=quote.condition_grade,
        base_value_egp=quote.base_value_egp,
        condition_multiplier=quote.condition_multiplier,
        cert_bonus_multiplier=quote.cert_bonus_multiplier,
        trade_in_value_egp=quote.trade_in_value_egp,
        target_product_id=quote.target_product_id,
        target_product_title=target_title,
        target_price_egp=quote.target_price_egp,
        net_payable_egp=quote.net_payable_egp,
        cert_metrics=cert_metrics,
        status=quote.status,
        order_id=quote.order_id,
        admin_notes=quote.admin_notes or "",
        reviewed_at=quote.reviewed_at,
        created_at=quote.created_at,
    )


def list_user_tradein_quotes(db: Session, user_id: int) -> list[TradeInQuoteResponse]:
    """Return all trade-in quotes belonging to an authenticated customer, newest first."""
    rows = (
        db.query(TradeInQuote)
        .filter(TradeInQuote.user_id == user_id)
        .order_by(TradeInQuote.id.desc())
        .limit(30)
        .all()
    )
    return [get_tradein_quote(db, r.quote_code) for r in rows]
