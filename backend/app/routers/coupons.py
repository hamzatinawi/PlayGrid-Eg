"""Role 3 — Promo Coupon Validation Router.

Validates promotional codes (seeded: `PLAY10` = 10% off >= 1,000 EGP,
`CAIRO250` = 250 EGP off >= 2,000 EGP). If `subtotal_egp` is omitted by the caller,
the validator falls back to the authenticated user's current shopping cart subtotal.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.rbac import get_current_user
from app.database import get_db
from app.models.user import User
from app.schemas.checkout import CouponValidateRequest, CouponValidateResponse
from app.services.checkout_service import build_cart_response, validate_coupon_for_subtotal

router = APIRouter(prefix="/coupons", tags=["Promo Coupons"])


@router.post("/validate", response_model=CouponValidateResponse)
def validate_coupon(
    payload: CouponValidateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Validate a promo coupon against active status, expiry, min order, and compute EGP discount."""
    subtotal = payload.subtotal_egp
    if subtotal is None:
        subtotal = build_cart_response(db, current_user.id).subtotal_egp

    coupon, discount_egp, final_total_egp = validate_coupon_for_subtotal(
        db,
        code=payload.code,
        subtotal_egp=subtotal,
    )
    return CouponValidateResponse(
        valid=True,
        code=coupon.code,
        discount_type=coupon.discount_type,
        discount_value=coupon.discount_value,
        min_order_egp=coupon.min_order_egp,
        subtotal_egp=round(subtotal, 2),
        discount_egp=discount_egp,
        final_total_egp=final_total_egp,
        message=f"Coupon '{coupon.code}' applied: -{discount_egp:,.2f} EGP discount.",
    )
