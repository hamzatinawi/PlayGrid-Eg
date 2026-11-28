import json
import secrets
from datetime import datetime, timezone
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.commerce import Product
from app.models.squad_bundles import SquadBundle, SquadBundleSlot
from app.models.user import User
from app.schemas.squad_bundles import (
    SquadBundleCreateRequest,
    SquadBundleItemInput,
    SquadBundleItemSummary,
    SquadBundlePreviewResponse,
    SquadBundleResponse,
    SquadBundleSlotResponse,
)

SQUAD_TIER_DISCOUNTS: dict[int, float] = {
    2: 8.0,
    3: 12.0,
    4: 15.0,
}


def get_squad_discount_pct(squad_size: int) -> float:
    """Return tiered squad discount percentage (2=8%, 3=12%, 4=15%)."""
    if squad_size not in SQUAD_TIER_DISCOUNTS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Squad size must be 2, 3, or 4 players.",
        )
    return SQUAD_TIER_DISCOUNTS[squad_size]


def calculate_squad_totals(
    db: Session,
    items: list[SquadBundleItemInput],
    squad_size: int,
) -> SquadBundlePreviewResponse:
    """Hydrate catalog items and compute exact tiered discount and per-player EGP share."""
    discount_pct = get_squad_discount_pct(squad_size)
    if not items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Select at least one item.")

    aggregated: dict[int, int] = {}
    for entry in items:
        aggregated[entry.product_id] = aggregated.get(entry.product_id, 0) + entry.quantity

    products = db.query(Product).filter(Product.id.in_(list(aggregated.keys()))).all()
    product_map = {p.id: p for p in products}
    if len(product_map) != len(aggregated):
        missing = sorted(set(aggregated.keys()) - set(product_map.keys()))
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product(s) not found: {missing}",
        )

    line_summaries: list[SquadBundleItemSummary] = []
    subtotal = 0.0
    for pid, qty in aggregated.items():
        prod = product_map[pid]
        line_total = round(prod.price_egp * qty, 2)
        subtotal += line_total
        line_summaries.append(
            SquadBundleItemSummary(
                product_id=prod.id,
                title=prod.title,
                category=prod.category,
                platform=prod.platform,
                unit_price_egp=prod.price_egp,
                quantity=qty,
                line_total_egp=line_total,
            )
        )

    subtotal = round(subtotal, 2)
    discount_egp = round(subtotal * (discount_pct / 100.0), 2)
    total_egp = round(subtotal - discount_egp, 2)
    per_player_egp = round(total_egp / squad_size, 2)

    return SquadBundlePreviewResponse(
        squad_size=squad_size,
        discount_pct=discount_pct,
        subtotal_egp=subtotal,
        discount_egp=discount_egp,
        total_egp=total_egp,
        per_player_egp=per_player_egp,
        items=line_summaries,
    )


def _generate_share_code(db: Session) -> str:
    for _ in range(10):
        candidate = f"PG-SQD-{secrets.token_hex(3).upper()}"
        if not db.query(SquadBundle.id).filter(SquadBundle.share_code == candidate).first():
            return candidate
    raise RuntimeError("Could not generate unique squad share code.")


def serialize_squad_bundle(bundle: SquadBundle) -> SquadBundleResponse:
    """Serialize a SquadBundle ORM instance with parsed line items and live slots."""
    raw_items = json.loads(bundle.items_json or "[]")
    items = [SquadBundleItemSummary(**item) for item in raw_items]
    slots = [SquadBundleSlotResponse.model_validate(s) for s in bundle.slots]
    claimed_count = sum(1 for s in slots if s.status == "CLAIMED")
    return SquadBundleResponse(
        id=bundle.id,
        share_code=bundle.share_code,
        title=bundle.title,
        host_name=bundle.host_name,
        squad_size=bundle.squad_size,
        discount_pct=bundle.discount_pct,
        subtotal_egp=bundle.subtotal_egp,
        discount_egp=bundle.discount_egp,
        total_egp=bundle.total_egp,
        per_player_egp=bundle.per_player_egp,
        status=bundle.status,
        claimed_slots_count=claimed_count,
        items=items,
        slots=slots,
        created_at=bundle.created_at,
    )


def create_squad_bundle(
    db: Session,
    *,
    payload: SquadBundleCreateRequest,
    host_user: Optional[User] = None,
    forced_share_code: Optional[str] = None,
) -> SquadBundleResponse:
    """Persist a new Squad Bundle and initialize 1 host-claimed slot + (N-1) open friend slots."""
    calc = calculate_squad_totals(db, payload.items, payload.squad_size)
    share_code = forced_share_code or _generate_share_code(db)
    host_display = host_user.full_name if host_user else payload.host_name.strip()

    bundle = SquadBundle(
        share_code=share_code,
        title=payload.title.strip(),
        host_user_id=host_user.id if host_user else None,
        host_name=host_display,
        squad_size=calc.squad_size,
        discount_pct=calc.discount_pct,
        subtotal_egp=calc.subtotal_egp,
        discount_egp=calc.discount_egp,
        total_egp=calc.total_egp,
        per_player_egp=calc.per_player_egp,
        items_json=json.dumps([item.model_dump() for item in calc.items]),
        status="OPEN",
    )
    db.add(bundle)
    db.commit()
    db.refresh(bundle)

    # Distribute total accurately across slots (host absorbs any rounding penny)
    remainder = round(calc.total_egp - (calc.per_player_egp * calc.squad_size), 2)
    now = datetime.now(timezone.utc)
    for idx in range(1, calc.squad_size + 1):
        slot_share = round(calc.per_player_egp + (remainder if idx == 1 else 0.0), 2)
        is_host = idx == 1
        db.add(
            SquadBundleSlot(
                bundle_id=bundle.id,
                slot_number=idx,
                claimed_by_user_id=host_user.id if (is_host and host_user) else None,
                claimer_name=host_display if is_host else "",
                share_egp=slot_share,
                status="CLAIMED" if is_host else "OPEN",
                claimed_at=now if is_host else None,
            )
        )
    db.commit()
    db.refresh(bundle)
    return serialize_squad_bundle(bundle)


def get_squad_bundle_by_code(db: Session, share_code: str) -> SquadBundleResponse:
    """Retrieve a persistent Squad Bundle by its share code."""
    clean_code = share_code.strip().upper()
    bundle = db.query(SquadBundle).filter(SquadBundle.share_code == clean_code).first()
    if not bundle:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Squad bundle '{clean_code}' was not found.",
        )
    return serialize_squad_bundle(bundle)


def list_squad_bundles(db: Session, limit: int = 12) -> list[SquadBundleResponse]:
    """List recent active Squad Bundles."""
    bundles = db.query(SquadBundle).order_by(SquadBundle.id.desc()).limit(limit).all()
    return [serialize_squad_bundle(b) for b in bundles]


def claim_squad_slot(
    db: Session,
    *,
    share_code: str,
    slot_number: int,
    claimer_name: str,
    user: Optional[User] = None,
) -> SquadBundleResponse:
    """Claim an OPEN slot in a Squad Bundle and mark bundle READY once all seats are filled."""
    clean_code = share_code.strip().upper()
    bundle = db.query(SquadBundle).filter(SquadBundle.share_code == clean_code).first()
    if not bundle:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Squad bundle not found.")

    slot = (
        db.query(SquadBundleSlot)
        .filter(SquadBundleSlot.bundle_id == bundle.id, SquadBundleSlot.slot_number == slot_number)
        .first()
    )
    if not slot:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Squad slot not found.")
    if slot.status == "CLAIMED":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This squad slot is already claimed.")

    slot.status = "CLAIMED"
    slot.claimer_name = user.full_name if user else claimer_name.strip()
    slot.claimed_by_user_id = user.id if user else None
    slot.claimed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(bundle)

    if all(s.status == "CLAIMED" for s in bundle.slots):
        bundle.status = "READY"
        db.commit()
        db.refresh(bundle)

    return serialize_squad_bundle(bundle)


def seed_sample_squad_bundles(db: Session) -> None:
    """Idempotently seed a demo 4-player Co-Op Squad Bundle if none exist."""
    if db.query(SquadBundle).count() > 0:
        return
    fc25 = db.query(Product).filter(Product.slug.ilike("%fc-25%")).first()
    dualsense = db.query(Product).filter(Product.slug.ilike("%dualsense%")).first()
    headset = db.query(Product).filter(Product.slug.ilike("%pulse%")).first()
    items = []
    if fc25:
        items.append(SquadBundleItemInput(product_id=fc25.id, quantity=1))
    if dualsense:
        items.append(SquadBundleItemInput(product_id=dualsense.id, quantity=2))
    if headset:
        items.append(SquadBundleItemInput(product_id=headset.id, quantity=1))
    if not items:
        first_prod = db.query(Product).first()
        if not first_prod:
            return
        items.append(SquadBundleItemInput(product_id=first_prod.id, quantity=2))

    host = db.query(User).filter(User.email == "ahmed@playgrid.eg").first()
    create_squad_bundle(
        db,
        payload=SquadBundleCreateRequest(
            title="New Cairo Co-Op Night Bundle (FC 25 + DualSense)",
            host_name="Ahmed Khaled",
            squad_size=4,
            items=items,
        ),
        host_user=host,
        forced_share_code="PG-SQD-DEMO01",
    )
