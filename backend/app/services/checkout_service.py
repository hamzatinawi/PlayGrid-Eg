"""Role 3 — Checkout Domain Services.

Shared business logic for computing cart totals, validating promo coupons against
expiry/usage/minimum-order rules (handling SQLite naive vs. UTC datetimes safely),
and serializing orders with their itemized products and chronological status timeline.
"""

import json
from datetime import datetime, timezone
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.commerce import CartItem, Coupon, Order, OrderItem, OrderStatusEvent, Product
from app.schemas.checkout import (
    CartItemResponse,
    CartResponse,
    OrderDetailResponse,
    OrderItemResponse,
    OrderStatusEventResponse,
    OrderSummaryResponse,
    ShippingSnapshot,
    TrackingStage,
)


def build_cart_response(db: Session, user_id: int) -> CartResponse:
    """Fetch and compute the authenticated user's persistent shopping cart."""
    rows = (
        db.query(CartItem, Product)
        .join(Product, CartItem.product_id == Product.id)
        .filter(CartItem.user_id == user_id)
        .order_by(CartItem.id.asc())
        .all()
    )

    items: list[CartItemResponse] = []
    total_items = 0
    subtotal = 0.0
    for cart_item, product in rows:
        line_total = round(product.price_egp * cart_item.quantity, 2)
        total_items += cart_item.quantity
        subtotal += line_total
        items.append(
            CartItemResponse(
                id=cart_item.id,
                product_id=product.id,
                title=product.title,
                slug=product.slug,
                category=product.category,
                platform=product.platform,
                image_url=product.image_url,
                unit_price_egp=product.price_egp,
                quantity=cart_item.quantity,
                stock_qty=product.stock_qty,
                line_total_egp=line_total,
                added_at=cart_item.added_at,
            )
        )

    return CartResponse(
        items=items,
        total_items=total_items,
        subtotal_egp=round(subtotal, 2),
    )


def validate_coupon_for_subtotal(
    db: Session,
    code: str,
    subtotal_egp: float,
) -> tuple[Coupon, float, float]:
    """Validate coupon status, expiry, usage cap, and min order; return (coupon, discount, total)."""
    norm_code = code.strip().upper()
    coupon = db.query(Coupon).filter(Coupon.code == norm_code).first()
    if not coupon:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Promo coupon '{norm_code}' was not found.",
        )

    if not coupon.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Promo coupon '{norm_code}' is no longer active.",
        )

    if coupon.expires_at is not None:
        expires_at = (
            coupon.expires_at
            if coupon.expires_at.tzinfo is not None
            else coupon.expires_at.replace(tzinfo=timezone.utc)
        )
        if expires_at < datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Promo coupon '{norm_code}' has expired.",
            )

    if coupon.used_count >= coupon.max_uses:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Promo coupon '{norm_code}' has reached its maximum usage limit.",
        )

    if subtotal_egp < coupon.min_order_egp:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Minimum order of {coupon.min_order_egp:,.2f} EGP is required for '{norm_code}' "
                f"(current subtotal: {subtotal_egp:,.2f} EGP)."
            ),
        )

    if coupon.discount_type == "PERCENT":
        discount_egp = round(subtotal_egp * (coupon.discount_value / 100.0), 2)
    else:
        discount_egp = round(min(coupon.discount_value, subtotal_egp), 2)

    final_total_egp = round(max(0.0, subtotal_egp - discount_egp), 2)
    return coupon, discount_egp, final_total_egp


def parse_shipping_snapshot(raw_json: str) -> ShippingSnapshot:
    """Safely deserialize an order's shipping snapshot JSON."""
    try:
        data = json.loads(raw_json or "{}")
    except json.JSONDecodeError:
        data = {}
    return ShippingSnapshot(
        full_name=str(data.get("full_name", "")),
        phone=str(data.get("phone", "")),
        city=str(data.get("city", "Cairo")),
        shipping_address=str(data.get("shipping_address", "")),
        notes=str(data.get("notes", "")),
    )


def _load_order_items(db: Session, order_id: int) -> list[OrderItemResponse]:
    rows = (
        db.query(OrderItem, Product)
        .join(Product, OrderItem.product_id == Product.id)
        .filter(OrderItem.order_id == order_id)
        .order_by(OrderItem.id.asc())
        .all()
    )
    return [
        OrderItemResponse(
            id=oi.id,
            product_id=oi.product_id,
            product_title=product.title,
            platform=product.platform,
            category=product.category,
            image_url=product.image_url,
            quantity=oi.quantity,
            unit_price_egp=oi.unit_price_egp,
            line_total_egp=round(oi.unit_price_egp * oi.quantity, 2),
        )
        for oi, product in rows
    ]


def serialize_order_summary(db: Session, order: Order) -> OrderSummaryResponse:
    """Serialize an Order into a summary DTO including item count and coupon code."""
    coupon_code: Optional[str] = None
    if order.coupon_id is not None:
        coupon = db.query(Coupon).filter(Coupon.id == order.coupon_id).first()
        coupon_code = coupon.code if coupon else None

    item_count = sum(item.quantity for item in order.items)
    return OrderSummaryResponse(
        id=order.id,
        order_number=order.order_number,
        user_id=order.user_id,
        coupon_id=order.coupon_id,
        coupon_code=coupon_code,
        subtotal_egp=order.subtotal_egp,
        discount_egp=order.discount_egp,
        total_egp=order.total_egp,
        payment_method=order.payment_method,
        payment_reference=order.payment_reference,
        status=order.status,
        shipping=parse_shipping_snapshot(order.shipping_snapshot_json),
        item_count=item_count,
        created_at=order.created_at,
        trade_in_quote_code=order.trade_in_quote_code,
        trade_in_credit_egp=float(order.trade_in_credit_egp or 0.0),
    )


# Visual 4-stage customer tracking timeline (Amazon/Noon style). Each stage is reached when the
# order passes through any of the mapped internal fulfilment statuses.
TRACKING_STAGES: list[tuple[str, str, tuple[str, ...]]] = [
    ("CONFIRMED", "Confirmed", ("PLACED", "CONFIRMED")),
    ("DIAGNOSTIC_VERIFIED", "Diagnostic Verified", ("PACKED", "DIAGNOSTIC_VERIFIED")),
    ("OUT_FOR_DELIVERY", "Out for Delivery", ("SHIPPED", "OUT_FOR_DELIVERY")),
    ("DELIVERED", "Delivered", ("DELIVERED",)),
]
STATUS_STAGE_INDEX: dict[str, int] = {
    status: idx for idx, (_, _, statuses) in enumerate(TRACKING_STAGES) for status in statuses
}
# Post-delivery states keep the full timeline lit.
STATUS_STAGE_INDEX.update({"RETURN_REQUESTED": 3, "REFUNDED": 3})


def build_tracking_stages(order_status: str, events: list[OrderStatusEvent]) -> list[TrackingStage]:
    """Map internal fulfilment statuses + history onto the 4-stage customer tracking timeline."""
    current_idx = STATUS_STAGE_INDEX.get(order_status, -1 if order_status == "CANCELLED" else 0)
    reached_at: dict[int, Optional[datetime]] = {}
    for ev in events:
        idx = STATUS_STAGE_INDEX.get(ev.status)
        if idx is not None and idx not in reached_at and not ev.status.startswith("RETURN"):
            reached_at[idx] = ev.created_at
    stages: list[TrackingStage] = []
    for idx, (key, label, _) in enumerate(TRACKING_STAGES):
        reached = idx <= current_idx
        stages.append(
            TrackingStage(
                key=key,
                label=label,
                reached=reached,
                current=idx == current_idx,
                reached_at=reached_at.get(idx) if reached else None,
            )
        )
    return stages


def serialize_order_detail(db: Session, order: Order) -> OrderDetailResponse:
    """Serialize an Order with its line items and chronological status timeline."""
    summary = serialize_order_summary(db, order)
    items = _load_order_items(db, order.id)
    events = (
        db.query(OrderStatusEvent)
        .filter(OrderStatusEvent.order_id == order.id)
        .order_by(OrderStatusEvent.id.asc())
        .all()
    )
    return OrderDetailResponse(
        **summary.model_dump(),
        items=items,
        timeline=[OrderStatusEventResponse.model_validate(e) for e in events],
        tracking=build_tracking_stages(order.status, events),
    )
