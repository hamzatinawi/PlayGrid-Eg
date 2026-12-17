"""Role 3 — Orders, Timeline & Branded PDF Invoice Router.

Order Lifecycle Transitions (shared with Role 4 Admin BI):
    PLACED -> CONFIRMED -> PACKED -> SHIPPED -> DELIVERED
    (or RETURN_REQUESTED via customer/admin return workflows)

Payment Simulation Contracts:
    - `COD`: Cash on Delivery; `payment_reference` is optional.
    - `INSTAPAY`: Requires non-empty `payment_reference` (IPA handle or transfer ref).
    - `VODAFONE_CASH`: Requires non-empty `payment_reference` (wallet number or txn ref).
"""

import io
import json
import secrets
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.audit import log_audit_event
from app.core.rbac import get_client_ip, get_current_user
from app.database import get_db
from app.models.commerce import CartItem, Order, OrderItem, OrderStatusEvent, Product
from app.models.trade_in import TradeInQuote
from app.models.user import User
from app.schemas.checkout import (
    InvoiceDataResponse,
    OrderCreateRequest,
    OrderDetailResponse,
)
from app.services.checkout_service import (
    serialize_order_detail,
    validate_coupon_for_subtotal,
)
from app.services.invoice_service import build_order_invoice_pdf

router = APIRouter(prefix="/orders", tags=["Orders & PDF Invoices"])


def _get_authorized_order(db: Session, order_id: int, current_user: User) -> Order:
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Order #{order_id} was not found.",
        )
    if order.user_id != current_user.id and current_user.role not in ("super_admin", "inventory_manager"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this order.",
        )
    return order


@router.post("", response_model=OrderDetailResponse, status_code=status.HTTP_201_CREATED)
def place_order(
    payload: OrderCreateRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a transactional order from the user's cart, deduct stock, apply coupon, and log PLACED."""
    payment_ref = payload.payment_reference.strip()
    if payload.payment_method == "INSTAPAY" and not payment_ref:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="InstaPay payment reference or IPA handle is required.",
        )
    if payload.payment_method == "VODAFONE_CASH" and not payment_ref:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Vodafone Cash wallet number or transaction reference is required.",
        )

    cart_rows = (
        db.query(CartItem)
        .filter(CartItem.user_id == current_user.id)
        .order_by(CartItem.id.asc())
        .all()
    )
    if not cart_rows:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your shopping cart is empty.",
        )

    try:
        # Atomic checkout sequence: stock check -> coupon -> deduct stock -> order + items + PLACED event -> clear cart
        paired_items: list[tuple[CartItem, Product]] = []
        subtotal_egp = 0.0
        for cart_item in cart_rows:
            product = db.query(Product).filter(Product.id == cart_item.product_id).first()
            if not product:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Product #{cart_item.product_id} is no longer available.",
                )
            if cart_item.quantity > product.stock_qty:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=(
                        f"Insufficient stock for '{product.title}': "
                        f"requested {cart_item.quantity}, available {product.stock_qty}."
                    ),
                )
            paired_items.append((cart_item, product))
            subtotal_egp += product.price_egp * cart_item.quantity

        subtotal_egp = round(subtotal_egp, 2)
        coupon_id = None
        discount_egp = 0.0
        total_egp = subtotal_egp

        if payload.coupon_code:
            coupon, discount_egp, total_egp = validate_coupon_for_subtotal(
                db,
                code=payload.coupon_code,
                subtotal_egp=subtotal_egp,
            )
            coupon.used_count += 1
            coupon_id = coupon.id

        # v2.1 — Instant Trade-In credit (quote must be fresh and belong to this customer or be a guest quote)
        trade_in_quote = None
        trade_in_credit = 0.0
        if payload.trade_in_quote_code:
            trade_in_quote = (
                db.query(TradeInQuote)
                .filter(TradeInQuote.quote_code == payload.trade_in_quote_code)
                .first()
            )
            if not trade_in_quote:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Trade-in quote '{payload.trade_in_quote_code}' was not found.",
                )
            if trade_in_quote.user_id not in (None, current_user.id):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="This trade-in quote belongs to another account.",
                )
            if trade_in_quote.status != "QUOTED":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Trade-in quote '{trade_in_quote.quote_code}' was already used ({trade_in_quote.status}).",
                )
            trade_in_credit = round(min(float(trade_in_quote.trade_in_value_egp), total_egp), 2)
            total_egp = round(max(0.0, total_egp - trade_in_credit), 2)

        for cart_item, product in paired_items:
            product.stock_qty -= cart_item.quantity

        order_number = f"PG-ORD-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{secrets.token_hex(3).upper()}"
        shipping_snapshot = {
            "full_name": (payload.full_name or current_user.full_name).strip(),
            "phone": (payload.phone if payload.phone is not None else current_user.phone).strip(),
            "city": (payload.city or current_user.city or "Cairo").strip(),
            "shipping_address": (payload.shipping_address or current_user.shipping_address or "Cairo, Egypt").strip(),
            "notes": payload.notes.strip(),
        }

        order = Order(
            order_number=order_number,
            user_id=current_user.id,
            coupon_id=coupon_id,
            subtotal_egp=subtotal_egp,
            discount_egp=discount_egp,
            total_egp=total_egp,
            payment_method=payload.payment_method,
            payment_reference=payment_ref,
            status="PLACED",
            shipping_snapshot_json=json.dumps(shipping_snapshot),
            trade_in_quote_code=trade_in_quote.quote_code if trade_in_quote else None,
            trade_in_credit_egp=trade_in_credit,
        )
        db.add(order)
        db.flush()

        if trade_in_quote is not None:
            trade_in_quote.status = "PENDING_INSPECTION"
            trade_in_quote.order_id = order.id
            trade_in_quote.user_id = current_user.id

        for cart_item, product in paired_items:
            db.add(
                OrderItem(
                    order_id=order.id,
                    product_id=product.id,
                    quantity=cart_item.quantity,
                    unit_price_egp=product.price_egp,
                )
            )

        ref_suffix = f" (Ref: {payment_ref})" if payment_ref else ""
        db.add(
            OrderStatusEvent(
                order_id=order.id,
                status="PLACED",
                note=f"Order placed via {payload.payment_method}{ref_suffix}.",
            )
        )

        db.query(CartItem).filter(CartItem.user_id == current_user.id).delete(synchronize_session=False)

        log_audit_event(
            db,
            actor_id=current_user.id,
            actor_email=current_user.email,
            actor_role=current_user.role,
            action="ORDER_PLACED",
            entity_type="order",
            entity_id=order.order_number,
            details={
                "order_id": order.id,
                "payment_method": order.payment_method,
                "total_egp": order.total_egp,
                "discount_egp": order.discount_egp,
                "coupon_code": payload.coupon_code,
                "trade_in_quote_code": order.trade_in_quote_code,
                "trade_in_credit_egp": trade_in_credit,
            },
            ip_address=get_client_ip(request),
            commit=False,
        )

        # Commit order, stock deduction, status event, cart deletion, and audit entry together.
        db.commit()
        db.refresh(order)
        return serialize_order_detail(db, order)
    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise


@router.get("/my", response_model=list[OrderDetailResponse])
def list_my_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return all orders belonging to the authenticated user, sorted newest first."""
    orders = (
        db.query(Order)
        .filter(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc(), Order.id.desc())
        .all()
    )
    return [serialize_order_detail(db, order) for order in orders]


@router.get("/{order_id}/timeline", response_model=OrderDetailResponse)
def get_order_timeline(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return full order details and chronological OrderStatusEvent timeline."""
    order = _get_authorized_order(db, order_id, current_user)
    return serialize_order_detail(db, order)


@router.get("/{order_id}/invoice.pdf")
def download_order_invoice_pdf(
    order_id: int,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate and stream a downloadable branded PDF invoice with an embedded QR code."""
    order = _get_authorized_order(db, order_id, current_user)
    detail = serialize_order_detail(db, order)
    owner = db.query(User).filter(User.id == order.user_id).first()

    base_url = str(request.base_url).rstrip("/")
    verification_url = f"{base_url}/api/orders/{order.id}/timeline"

    invoice_data = InvoiceDataResponse(
        order_number=detail.order_number,
        issued_at=detail.created_at,
        customer_name=owner.full_name if owner else detail.shipping.full_name,
        customer_email=owner.email if owner else "",
        shipping=detail.shipping,
        payment_method=detail.payment_method,
        payment_reference=detail.payment_reference,
        status=detail.status,
        coupon_code=detail.coupon_code,
        subtotal_egp=detail.subtotal_egp,
        discount_egp=detail.discount_egp,
        total_egp=detail.total_egp,
        items=detail.items,
        verification_url=verification_url,
        trade_in_quote_code=detail.trade_in_quote_code,
        trade_in_credit_egp=detail.trade_in_credit_egp,
    )
    pdf_bytes = build_order_invoice_pdf(invoice_data)
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="invoice_{order.order_number}.pdf"'
        },
    )
