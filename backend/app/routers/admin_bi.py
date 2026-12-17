"""Role 4 — Admin BI & Analytics router (PG-401 … PG-405).

* ``/api/admin/bi/*``, ``/api/admin/orders*``, ``/api/admin/returns*`` — staff only
  (``super_admin`` / ``inventory_manager``).
* ``POST /api/recommendations`` — public (user id recorded when a valid token is sent).
"""
import csv
import io
import json
from datetime import datetime, timezone
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import StreamingResponse
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.audit import log_audit_event
from app.core.rbac import get_client_ip, get_optional_user, require_roles
from app.database import get_db
from app.models.commerce import (
    Order,
    OrderItem,
    OrderStatusEvent,
    Product,
    RecommendationLog,
    ReturnRequest,
    SearchGap,
)
from app.models.trade_in import TradeInQuote
from app.models.user import User
from app.schemas.admin_bi import (
    TRADEIN_ADMIN_STATUSES,
    AdminProductUpdate,
    CopilotSetupRequest,
    OrderStatusUpdate,
    RecommendationRequest,
    ReturnStatusUpdate,
    TradeInReviewUpdate,
)
from app.services.admin_bi_service import (
    LOW_STOCK_THRESHOLD,
    ORDER_STATUSES,
    RETURN_STATUSES,
    build_overview,
    build_revenue_series,
    recommend_products,
)

staff_only = require_roles("super_admin", "inventory_manager")

admin_router = APIRouter(prefix="/admin", tags=["Role 4 · Admin BI & Analytics"])
public_router = APIRouter(tags=["Role 4 · Recommendations"])


# ---------------------------------------------------------------------------
# Serializers
# ---------------------------------------------------------------------------

def _iso(value) -> Optional[str]:
    return value.isoformat() if value else None


def _serialize_order(order: Order, user: Optional[User], products: dict[int, Product]) -> dict[str, Any]:
    return {
        "id": order.id,
        "order_number": order.order_number,
        "user_id": order.user_id,
        "customer_name": user.full_name if user else "",
        "customer_email": user.email if user else "",
        "customer_city": user.city if user else "",
        "subtotal_egp": order.subtotal_egp,
        "discount_egp": order.discount_egp,
        "total_egp": order.total_egp,
        "payment_method": order.payment_method,
        "payment_reference": order.payment_reference,
        "status": order.status,
        "created_at": _iso(order.created_at),
        "items": [
            {
                "product_id": it.product_id,
                "title": products[it.product_id].title if it.product_id in products else f"#{it.product_id}",
                "quantity": it.quantity,
                "unit_price_egp": it.unit_price_egp,
            }
            for it in order.items
        ],
        "timeline": [
            {"status": ev.status, "note": ev.note, "created_at": _iso(ev.created_at)}
            for ev in sorted(order.timeline, key=lambda e: e.id)
        ],
    }


def _serialize_return(rr: ReturnRequest, order: Optional[Order], user: Optional[User]) -> dict[str, Any]:
    return {
        "id": rr.id,
        "order_id": rr.order_id,
        "order_number": order.order_number if order else "",
        "order_total_egp": order.total_egp if order else 0.0,
        "order_status": order.status if order else "",
        "user_id": rr.user_id,
        "customer_name": user.full_name if user else "",
        "customer_email": user.email if user else "",
        "reason": rr.reason,
        "status": rr.status,
        "admin_notes": rr.admin_notes,
        "created_at": _iso(rr.created_at),
    }


def _filtered_orders(db: Session, status: Optional[str], search: Optional[str]):
    query = db.query(Order).outerjoin(User, User.id == Order.user_id)
    if status:
        query = query.filter(Order.status == status.strip().upper())
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Order.order_number.ilike(term),
                Order.payment_reference.ilike(term),
                User.email.ilike(term),
                User.full_name.ilike(term),
            )
        )
    return query


def _audit(db: Session, request: Request, actor: User, action: str, entity_type: str, entity_id, details: dict) -> None:
    log_audit_event(
        db,
        actor_id=actor.id,
        actor_email=actor.email,
        actor_role=actor.role,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details,
        ip_address=get_client_ip(request),
        commit=False,
    )


# ---------------------------------------------------------------------------
# PG-401 — Executive BI overview & revenue series
# ---------------------------------------------------------------------------

@admin_router.get("/bi/overview")
def bi_overview(
    days: int = Query(default=30, ge=1, le=365),
    _: User = Depends(staff_only),
    db: Session = Depends(get_db),
):
    """GMV (EGP), order KPIs, platform/category/payment breakdowns and top products."""
    return build_overview(db, days=days)


@admin_router.get("/bi/revenue-series")
def bi_revenue_series(
    days: int = Query(default=30, ge=1, le=365),
    _: User = Depends(staff_only),
    db: Session = Depends(get_db),
):
    """Zero-filled daily revenue and order counts for the selected window."""
    series = build_revenue_series(db, days=days)
    return {
        "window_days": days,
        "total_revenue_egp": round(sum(p["revenue_egp"] for p in series), 2),
        "total_orders": sum(p["orders"] for p in series),
        "points": series,
    }


# ---------------------------------------------------------------------------
# PG-402 — Critical low-stock alerts
# ---------------------------------------------------------------------------

@admin_router.get("/bi/low-stock")
def bi_low_stock(
    threshold: int = Query(default=LOW_STOCK_THRESHOLD, ge=0, le=1000),
    _: User = Depends(staff_only),
    db: Session = Depends(get_db),
):
    """Products at or below ``threshold`` units (default 5), most urgent first."""
    rows = (
        db.query(Product)
        .filter(Product.stock_qty <= threshold)
        .order_by(Product.stock_qty.asc(), Product.title.asc())
        .all()
    )

    def _severity(qty: int) -> str:
        if qty <= 0:
            return "OUT_OF_STOCK"
        if qty <= 2:
            return "CRITICAL"
        return "LOW"

    return {
        "threshold": threshold,
        "total": len(rows),
        "items": [
            {
                "product_id": p.id,
                "title": p.title,
                "category": p.category,
                "platform": p.platform,
                "price_egp": p.price_egp,
                "stock_qty": p.stock_qty,
                "severity": _severity(p.stock_qty),
                "image_url": p.image_url,
            }
            for p in rows
        ],
    }


# ---------------------------------------------------------------------------
# PG-403 — Orders, returns & CSV export
# ---------------------------------------------------------------------------

@admin_router.get("/orders")
def list_orders(
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=120),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    _: User = Depends(staff_only),
    db: Session = Depends(get_db),
):
    query = _filtered_orders(db, status, search)
    total = query.count()
    orders = query.order_by(Order.created_at.desc(), Order.id.desc()).offset(offset).limit(limit).all()
    users = {u.id: u for u in db.query(User).filter(User.id.in_({o.user_id for o in orders})).all()} if orders else {}
    product_ids = {it.product_id for o in orders for it in o.items}
    products = {p.id: p for p in db.query(Product).filter(Product.id.in_(product_ids)).all()} if product_ids else {}
    return {
        "total": total,
        "statuses": ORDER_STATUSES,
        "items": [_serialize_order(o, users.get(o.user_id), products) for o in orders],
    }


def _csv_cell(value: Any) -> str:
    """Neutralize leading spreadsheet formula characters to prevent CSV injection."""
    text = "" if value is None else str(value)
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return f"'{text}"
    return text


@admin_router.get("/orders/export.csv")
def export_orders_csv(
    request: Request,
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=120),
    current_user: User = Depends(staff_only),
    db: Session = Depends(get_db),
):
    """Download filtered orders (up to 5,000) as CSV, one row per order."""
    orders = _filtered_orders(db, status, search).order_by(Order.created_at.desc()).limit(5000).all()
    users = {u.id: u for u in db.query(User).filter(User.id.in_({o.user_id for o in orders})).all()} if orders else {}

    buffer = io.StringIO()
    buffer.write("\ufeff")  # UTF-8 BOM so Excel renders Arabic names correctly
    writer = csv.writer(buffer)
    writer.writerow([
        "order_number", "created_at", "status", "customer_name", "customer_email", "city",
        "payment_method", "payment_reference", "items_count", "subtotal_egp", "discount_egp", "total_egp",
    ])
    for o in orders:
        u = users.get(o.user_id)
        writer.writerow([
            _csv_cell(o.order_number),
            _csv_cell(_iso(o.created_at) or ""),
            _csv_cell(o.status),
            _csv_cell(u.full_name if u else ""),
            _csv_cell(u.email if u else ""),
            _csv_cell(u.city if u else ""),
            _csv_cell(o.payment_method),
            _csv_cell(o.payment_reference),
            sum(it.quantity for it in o.items),
            f"{o.subtotal_egp:.2f}",
            f"{o.discount_egp:.2f}",
            f"{o.total_egp:.2f}",
        ])

    _audit(db, request, current_user, "ORDERS_CSV_EXPORTED", "order", None,
           {"rows": len(orders), "status": status, "search": search})
    db.commit()

    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": "attachment; filename=playgrid_orders.csv"},
    )


@admin_router.patch("/orders/{order_id}")
def update_order_status(
    order_id: int,
    payload: OrderStatusUpdate,
    request: Request,
    current_user: User = Depends(staff_only),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    previous = order.status
    order.status = payload.status
    db.add(OrderStatusEvent(order_id=order.id, status=payload.status,
                            note=payload.note or f"Updated by {current_user.role}"))
    _audit(db, request, current_user, "ORDER_STATUS_UPDATED", "order", order.order_number,
           {"from": previous, "to": payload.status, "note": payload.note})
    db.commit()
    db.refresh(order)
    user = db.query(User).filter(User.id == order.user_id).first()
    products = {p.id: p for p in db.query(Product).filter(Product.id.in_({it.product_id for it in order.items})).all()}
    return _serialize_order(order, user, products)


@admin_router.get("/returns")
def list_returns(
    status: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    _: User = Depends(staff_only),
    db: Session = Depends(get_db),
):
    query = db.query(ReturnRequest)
    if status:
        query = query.filter(ReturnRequest.status == status.strip().upper())
    total = query.count()
    rows = query.order_by(ReturnRequest.created_at.desc(), ReturnRequest.id.desc()).offset(offset).limit(limit).all()
    orders = {o.id: o for o in db.query(Order).filter(Order.id.in_({r.order_id for r in rows})).all()} if rows else {}
    users = {u.id: u for u in db.query(User).filter(User.id.in_({r.user_id for r in rows})).all()} if rows else {}
    counts = {s: db.query(ReturnRequest).filter(ReturnRequest.status == s).count() for s in RETURN_STATUSES}
    return {
        "total": total,
        "statuses": RETURN_STATUSES,
        "counts": counts,
        "items": [_serialize_return(r, orders.get(r.order_id), users.get(r.user_id)) for r in rows],
    }


@admin_router.patch("/returns/{return_id}")
def update_return(
    return_id: int,
    payload: ReturnStatusUpdate,
    request: Request,
    current_user: User = Depends(staff_only),
    db: Session = Depends(get_db),
):
    rr = db.query(ReturnRequest).filter(ReturnRequest.id == return_id).first()
    if not rr:
        raise HTTPException(status_code=404, detail="Return request not found.")
    previous = rr.status
    rr.status = payload.status
    if payload.admin_notes:
        rr.admin_notes = payload.admin_notes

    order = db.query(Order).filter(Order.id == rr.order_id).first()
    if order:
        if payload.status == "REFUNDED":
            order.status = "REFUNDED"
        elif payload.status == "REJECTED" and order.status == "RETURN_REQUESTED":
            order.status = "DELIVERED"
        elif payload.status in ("PENDING", "APPROVED"):
            order.status = "RETURN_REQUESTED"
        db.add(OrderStatusEvent(order_id=order.id, status=f"RETURN_{payload.status}",
                                note=(payload.admin_notes or f"Return {payload.status.lower()}")[:255]))

    _audit(db, request, current_user, "RETURN_STATUS_UPDATED", "return_request", rr.id,
           {"from": previous, "to": payload.status, "order_id": rr.order_id})
    db.commit()
    db.refresh(rr)
    user = db.query(User).filter(User.id == rr.user_id).first()
    return _serialize_return(rr, order, user)


# ---------------------------------------------------------------------------
# PG-405 — Missing-games search-gap radar
# ---------------------------------------------------------------------------

@admin_router.get("/bi/search-gaps")
def bi_search_gaps(
    limit: int = Query(default=20, ge=1, le=200),
    _: User = Depends(staff_only),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(SearchGap)
        .order_by(SearchGap.search_count.desc(), SearchGap.last_searched_at.desc())
        .limit(limit)
        .all()
    )
    total_searches = sum(g.search_count for g in db.query(SearchGap).all())
    return {
        "total_queries": db.query(SearchGap).count(),
        "total_searches": total_searches,
        "items": [
            {
                "id": g.id,
                "query_text": g.query_text,
                "search_count": g.search_count,
                "last_searched_at": _iso(g.last_searched_at),
            }
            for g in rows
        ],
    }


# ---------------------------------------------------------------------------
# PG-404 — Recommendations (public engine + staff telemetry)
# ---------------------------------------------------------------------------

@admin_router.get("/bi/recommendation-logs")
def bi_recommendation_logs(
    limit: int = Query(default=50, ge=1, le=200),
    _: User = Depends(staff_only),
    db: Session = Depends(get_db),
):
    rows = db.query(RecommendationLog).order_by(RecommendationLog.id.desc()).limit(limit).all()
    total = db.query(RecommendationLog).count()
    zero_results = sum(1 for r in db.query(RecommendationLog.recommended_product_ids).all() if r[0] in ("[]", ""))
    budgets = [r[0] for r in db.query(RecommendationLog.extracted_budget_egp).all() if r[0]]
    return {
        "total": total,
        "zero_result_count": zero_results,
        "avg_budget_egp": round(sum(budgets) / len(budgets), 2) if budgets else None,
        "items": [
            {
                "id": r.id,
                "user_id": r.user_id,
                "query_text": r.query_text,
                "extracted_budget_egp": r.extracted_budget_egp,
                "recommended_product_ids": json.loads(r.recommended_product_ids or "[]"),
                "created_at": _iso(r.created_at),
            }
            for r in rows
        ],
    }


@public_router.post("/recommendations")
def create_recommendations(
    payload: RecommendationRequest,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Budget/genre-aware game recommendations from free text (English or Egyptian Arabic)."""
    return recommend_products(
        db,
        query_text=payload.query,
        budget_egp=payload.budget_egp,
        platform=payload.platform,
        genres=payload.genres,
        limit=payload.limit,
        user_id=current_user.id if current_user else None,
    )


# ---------------------------------------------------------------------------
# v2.1 — Inventory & Pricing Management + Trade-In Approval Queue
# ---------------------------------------------------------------------------

@admin_router.get("/products")
def admin_list_products(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=120),
    _: User = Depends(staff_only),
    db: Session = Depends(get_db),
):
    """Full catalog listing for the Admin Command Center Inventory & Pricing tab."""
    q = db.query(Product)
    if category:
        q = q.filter(Product.category == category.strip())
    if search:
        term = f"%{search.strip()}%"
        q = q.filter(or_(Product.title.ilike(term), Product.platform.ilike(term), Product.genres_tags.ilike(term)))
    rows = q.order_by(Product.stock_qty.asc(), Product.id.asc()).all()
    return {
        "total": len(rows),
        "low_stock_threshold": LOW_STOCK_THRESHOLD,
        "items": [
            {
                "id": p.id,
                "title": p.title,
                "slug": p.slug,
                "category": p.category,
                "platform": p.platform,
                "price_egp": p.price_egp,
                "stock_qty": p.stock_qty,
                "is_featured": p.is_featured,
                "image_url": p.image_url,
            }
            for p in rows
        ],
    }


@admin_router.patch("/products/{product_id}")
def admin_update_product(
    product_id: int,
    payload: AdminProductUpdate,
    request: Request,
    current_user: User = Depends(staff_only),
    db: Session = Depends(get_db),
):
    """Update product EGP pricing, stock quantity, or featured status with full audit logging."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")

    changes: dict[str, Any] = {}
    if payload.price_egp is not None and round(payload.price_egp, 2) != product.price_egp:
        changes["price_egp"] = {"from": product.price_egp, "to": round(payload.price_egp, 2)}
        product.price_egp = round(payload.price_egp, 2)
    if payload.stock_qty is not None and payload.stock_qty != product.stock_qty:
        changes["stock_qty"] = {"from": product.stock_qty, "to": payload.stock_qty}
        product.stock_qty = payload.stock_qty
    if payload.is_featured is not None and payload.is_featured != product.is_featured:
        changes["is_featured"] = {"from": product.is_featured, "to": payload.is_featured}
        product.is_featured = payload.is_featured

    if changes:
        _audit(db, request, current_user, "PRODUCT_INVENTORY_UPDATED", "product", str(product.id), changes)
        db.commit()
        db.refresh(product)

    return {
        "id": product.id,
        "title": product.title,
        "category": product.category,
        "platform": product.platform,
        "price_egp": product.price_egp,
        "stock_qty": product.stock_qty,
        "is_featured": product.is_featured,
        "image_url": product.image_url,
    }


def _serialize_tradein(q: TradeInQuote, user: Optional[User]) -> dict[str, Any]:
    return {
        "id": q.id,
        "quote_code": q.quote_code,
        "user_id": q.user_id,
        "customer_name": user.full_name if user else "Guest Quote",
        "customer_email": user.email if user else "",
        "device_category": q.device_category,
        "device_model": q.device_model,
        "condition_grade": q.condition_grade,
        "cert_code": q.cert_code,
        "cert_health_grade": q.cert_health_grade,
        "cert_max_drift_pct": q.cert_max_drift_pct,
        "base_value_egp": q.base_value_egp,
        "trade_in_value_egp": q.trade_in_value_egp,
        "status": q.status,
        "order_id": q.order_id,
        "admin_notes": q.admin_notes or "",
        "reviewed_at": _iso(q.reviewed_at),
        "created_at": _iso(q.created_at),
    }


@admin_router.get("/trade-ins")
def admin_list_trade_ins(
    status: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    _: User = Depends(staff_only),
    db: Session = Depends(get_db),
):
    """List Trade-In quotes & physical inspection approval queue for Admin Command Center."""
    query = db.query(TradeInQuote)
    if status:
        query = query.filter(TradeInQuote.status == status.strip().upper())
    total = query.count()
    rows = query.order_by(TradeInQuote.id.desc()).limit(limit).all()
    user_ids = {r.user_id for r in rows if r.user_id}
    users = {u.id: u for u in db.query(User).filter(User.id.in_(user_ids)).all()} if user_ids else {}
    counts = {s: db.query(TradeInQuote).filter(TradeInQuote.status == s).count() for s in TRADEIN_ADMIN_STATUSES}
    return {
        "total": total,
        "statuses": TRADEIN_ADMIN_STATUSES,
        "counts": counts,
        "items": [_serialize_tradein(r, users.get(r.user_id)) for r in rows],
    }


@admin_router.patch("/trade-ins/{quote_id}")
def admin_review_trade_in(
    quote_id: int,
    payload: TradeInReviewUpdate,
    request: Request,
    current_user: User = Depends(staff_only),
    db: Session = Depends(get_db),
):
    """Approve or reject a customer Trade-In quote in the Admin Command Center queue."""
    quote = db.query(TradeInQuote).filter(TradeInQuote.id == quote_id).first()
    if not quote:
        raise HTTPException(status_code=404, detail="Trade-in quote not found.")
    previous = quote.status
    quote.status = payload.status
    if payload.admin_notes is not None:
        quote.admin_notes = payload.admin_notes.strip()
    quote.reviewed_by = current_user.id
    quote.reviewed_at = datetime.now(timezone.utc)

    _audit(
        db,
        request,
        current_user,
        "TRADE_IN_REVIEWED",
        "trade_in_quote",
        quote.quote_code,
        {"from": previous, "to": payload.status, "value_egp": quote.trade_in_value_egp},
    )
    db.commit()
    db.refresh(quote)
    user = db.query(User).filter(User.id == quote.user_id).first() if quote.user_id else None
    return _serialize_tradein(quote, user)


# ---------------------------------------------------------------------------
# v2.1 — Smart AI Shopping Copilot & Rig / Setup Builder
# ---------------------------------------------------------------------------

PLAY_STYLE_KEYWORDS: dict[str, list[str]] = {
    "competitive_sports": ["Sports", "Football", "Basketball", "Multiplayer", "Co-op", "Racing"],
    "story_rpg": ["RPG", "Story-Rich", "Open-World", "Single-Player", "Fantasy", "Mythology", "Samurai"],
    "couch_coop": ["Co-op", "Family", "Platformer", "Multiplayer", "Fighting"],
    "shooter_fighting": ["Shooter", "FPS", "Fighting", "Action", "Arcade"],
}


@public_router.post("/copilot/build-setup")
def build_copilot_setup(
    payload: CopilotSetupRequest,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Context-aware PlayGrid Copilot Rig & Squad Bundle builder tailored to EGP budget, play style & owned gear."""
    owned = {g.strip().lower() for g in payload.owned_gear}
    owns_console = any(k in owned for k in ("ps5", "ps4", "console"))
    owns_extra_pad = any(k in owned for k in ("extra_controller", "controller", "dualsense", "2_controllers"))
    owns_headset = any(k in owned for k in ("headset", "audio", "pulse"))

    platform = (payload.platform or "PS5").strip().upper()
    budget = float(payload.budget_egp)
    remaining = budget

    in_stock = (
        db.query(Product)
        .filter(Product.stock_qty > 0)
        .order_by(Product.is_featured.desc(), Product.price_egp.asc())
        .all()
    )

    picked: list[tuple[Product, str]] = []

    # 1. Console anchor if customer does not own one and budget allows
    if not owns_console:
        consoles = [
            p for p in in_stock
            if p.category == "Consoles" and (p.platform.upper() == platform or platform == "ALL")
        ] or [p for p in in_stock if p.category == "Consoles"]
        affordable_consoles = [c for c in consoles if c.price_egp <= remaining * 0.88]
        if affordable_consoles:
            chosen_console = sorted(affordable_consoles, key=lambda x: x.price_egp)[0]
            picked.append((chosen_console, "Primary Console Anchor"))
            remaining -= chosen_console.price_egp

    # 2. Extra controller if multiplayer / couch co-op (players >= 2) and user lacks a 2nd controller
    if payload.players >= 2 and not owns_extra_pad:
        pads = [
            p for p in in_stock
            if p.category == "Accessories"
            and "controller" in p.title.lower()
            and (p.platform.upper() == platform or platform == "ALL")
            and p.price_egp <= remaining * 0.72
        ]
        if pads:
            chosen_pad = sorted(pads, key=lambda x: x.price_egp)[0]
            picked.append((chosen_pad, f"Player 2 Co-Op Controller ({payload.players}P Ready)"))
            remaining -= chosen_pad.price_egp

    # 3. 3D Audio headset for competitive / story immersion when budget permits
    if not owns_headset and payload.play_style in ("story_rpg", "shooter_fighting") and remaining >= 5500:
        headsets = [
            p for p in in_stock
            if p.category == "Accessories" and "headset" in p.title.lower() and p.price_egp <= remaining * 0.65
        ]
        if headsets:
            picked.append((headsets[0], "3D Spatial Audio Upgrade"))
            remaining -= headsets[0].price_egp

    # 4. Curated games matching play style + free-text query within remaining EGP budget
    style_tags = PLAY_STYLE_KEYWORDS.get(payload.play_style, PLAY_STYLE_KEYWORDS["competitive_sports"])
    query_words = [w.lower() for w in payload.query.split() if len(w) >= 3]
    picked_ids = {p.id for p, _ in picked}

    candidate_games = [
        p for p in in_stock
        if p.category == "Games"
        and p.id not in picked_ids
        and (p.platform.upper() == platform or platform == "ALL" or p.platform.upper() == "PS4")
    ]

    def _score_game(prod: Product) -> float:
        hay = f"{prod.title} {prod.genres_tags} {prod.description}".lower()
        score = sum(3.0 for tag in style_tags if tag.lower() in hay)
        score += sum(4.0 for w in query_words if w in hay)
        if prod.is_featured:
            score += 1.5
        if prod.platform.upper() == platform:
            score += 1.0
        return score

    ranked_games = sorted(candidate_games, key=lambda g: (-_score_game(g), g.price_egp))
    for game in ranked_games:
        if len([1 for p, _ in picked if p.category == "Games"]) >= 3:
            break
        if game.price_egp <= remaining:
            picked.append((game, "Play-Style Match"))
            remaining -= game.price_egp

    # Fallback: always suggest at least the best-matching affordable item even on tight budgets
    if not picked and ranked_games:
        cheapest = min(ranked_games, key=lambda g: g.price_egp)
        picked.append((cheapest, "Closest Budget Match"))
        remaining = max(0.0, budget - cheapest.price_egp)

    subtotal_egp = round(sum(p.price_egp for p, _ in picked), 2)
    squad_discount_pct = {2: 8.0, 3: 12.0, 4: 15.0}.get(payload.players, 0.0) if len(picked) >= 2 else 0.0
    squad_savings_egp = round(subtotal_egp * (squad_discount_pct / 100.0), 2)
    squad_total_egp = round(subtotal_egp - squad_savings_egp, 2)
    per_player_egp = round(squad_total_egp / max(1, payload.players), 2)

    db.add(
        RecommendationLog(
            user_id=current_user.id if current_user else None,
            query_text=f"[Copilot:{payload.play_style}|{payload.players}P] {payload.query or 'Setup Builder'}",
            extracted_budget_egp=payload.budget_egp,
            recommended_product_ids=json.dumps([p.id for p, _ in picked]),
        )
    )
    db.commit()

    return {
        "budget_egp": payload.budget_egp,
        "platform": platform,
        "play_style": payload.play_style,
        "players": payload.players,
        "owned_gear": list(owned),
        "subtotal_egp": subtotal_egp,
        "remaining_budget_egp": round(max(0.0, budget - subtotal_egp), 2),
        "within_budget": subtotal_egp <= budget,
        "squad_bundle": {
            "eligible": len(picked) >= 2 and payload.players >= 2,
            "squad_size": payload.players,
            "discount_pct": squad_discount_pct,
            "savings_egp": squad_savings_egp,
            "squad_total_egp": squad_total_egp,
            "per_player_egp": per_player_egp,
        },
        "items": [
            {
                "product_id": p.id,
                "title": p.title,
                "category": p.category,
                "platform": p.platform,
                "price_egp": p.price_egp,
                "stock_qty": p.stock_qty,
                "image_url": p.image_url,
                "role_in_rig": role_label,
                "quantity": 1,
            }
            for p, role_label in picked
        ],
        "cart_payload": [{"product_id": p.id, "quantity": 1} for p, _ in picked],
        "summary": (
            f"Built a {len(picked)}-item {platform} setup for {subtotal_egp:,.0f} EGP "
            f"({round(max(0.0, budget - subtotal_egp)):,.0f} EGP under your {payload.budget_egp:,.0f} EGP budget)."
            if subtotal_egp <= budget
            else f"Closest {platform} match at {subtotal_egp:,.0f} EGP."
        ),
    }


# Single router mounted by app/main.py
router = APIRouter()
router.include_router(admin_router)
router.include_router(public_router)
