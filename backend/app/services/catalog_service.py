import re
from datetime import date, datetime, timezone
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.commerce import Order, OrderItem, Product, Review, SearchGap, Wishlist
from app.models.gamepad import GamepadCertificate
from app.models.storefront import ProductTrustProfile
from app.models.user import User
from app.models.vault import ConsoleVaultDevice
from app.schemas.product import (
    CatalogFacetsResponse,
    ComparisonRow,
    GamepadBadgeSummary,
    ProductCompareResponse,
    ProductResponse,
    ReviewResponse,
    VaultBadgeSummary,
)
from app.services.hash_chain import verify_full_chain

ARABIC_SYNONYMS: dict[str, list[str]] = {
    "بلايستيشن": ["playstation", "ps5", "ps4"],
    "بلاي": ["playstation", "ps5", "ps4"],
    "سوني": ["sony", "playstation", "ps5", "ps4", "dualsense"],
    "جهاز": ["console", "playstation", "ps5", "ps4"],
    "كونسول": ["console", "ps5", "ps4"],
    "دراع": ["controller", "dualsense", "dualshock"],
    "دراعات": ["controller", "dualsense", "dualshock"],
    "يد": ["controller", "dualsense", "dualshock"],
    "تحكم": ["controller", "dualsense", "dualshock"],
    "دوال": ["dualsense", "dualshock"],
    "فيفا": ["fc", "fifa", "football", "sports"],
    "كورة": ["football", "sports", "fc", "pes"],
    "كره": ["football", "sports", "fc", "pes"],
    "قدم": ["football", "sports"],
    "بيس": ["pes", "efootball"],
    "سبايدرمان": ["spider-man", "superhero"],
    "سبايدر": ["spider-man"],
    "اكشن": ["action"],
    "مغامرات": ["adventure"],
    "مغامره": ["adventure"],
    "قتال": ["fighting", "mortal", "tekken"],
    "سباق": ["racing", "gran turismo", "need for speed"],
    "سيارات": ["racing", "car", "gran turismo", "need for speed"],
    "سماعه": ["headset", "audio", "pulse"],
    "سماعات": ["headset", "audio", "pulse"],
    "تعاوني": ["co-op", "multiplayer"],
    "جماعي": ["multiplayer", "co-op"],
    "عائلي": ["family", "co-op"],
    "مستعمل": ["verified_pre_owned", "pre-owned", "used"],
    "مستعمله": ["verified_pre_owned", "pre-owned", "used"],
    "مضمون": ["verified_pre_owned", "verified", "clean"],
    "مفحوص": ["verified_pre_owned", "certified", "drift"],
    "جديد": ["new", "factory_sealed"],
    "الدن": ["elden"],
    "رينج": ["ring"],
    "ويتشر": ["witcher"],
    "هوجورتس": ["hogwarts"],
    "جود": ["god"],
    "شوتر": ["shooter", "fps", "call of duty"],
    "حرب": ["shooter", "call of duty", "warfare"],
}


def normalize_text(value: str) -> str:
    """Normalize English and Arabic text (diacritics, alef/teh/yeh forms) for resilient search."""
    text = (value or "").strip().lower()
    text = re.sub(r"[\u064B-\u065F\u0670]", "", text)
    text = text.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا")
    text = text.replace("ة", "ه").replace("ى", "ي")
    return text


def _warranty_active(warranty_expiry: str) -> bool:
    if not warranty_expiry:
        return False
    try:
        return date.fromisoformat(warranty_expiry[:10]) >= date.today()
    except ValueError:
        return False


def _product_haystack(product: Product, profile: Optional[ProductTrustProfile]) -> str:
    parts = [
        product.title,
        product.category,
        product.platform,
        product.genres_tags,
        product.description,
        product.pegi_rating,
    ]
    if profile:
        parts.extend([
            profile.condition,
            profile.condition_grade,
            profile.arabic_keywords,
            profile.inspection_summary,
            profile.linked_serial_number or "",
            profile.linked_cert_code or "",
        ])
    else:
        parts.append("new factory_sealed")
    return normalize_text(" ".join(parts))


def _matches_search(haystack: str, search: str) -> bool:
    tokens = [t for t in re.split(r"\s+", normalize_text(search)) if t]
    if not tokens:
        return True
    for token in tokens:
        if token in haystack:
            continue
        synonyms = ARABIC_SYNONYMS.get(token, [])
        if any(normalize_text(syn) in haystack for syn in synonyms):
            continue
        return False
    return True


def record_search_gap(db: Session, query_text: str) -> None:
    """Upsert zero-result storefront search queries for Role 4's Search-Gap Radar."""
    cleaned = query_text.strip().lower()[:160]
    if len(cleaned) < 2:
        return
    gap = db.query(SearchGap).filter(SearchGap.query_text == cleaned).first()
    now = datetime.now(timezone.utc)
    if gap:
        gap.search_count += 1
        gap.last_searched_at = now
    else:
        db.add(SearchGap(query_text=cleaned, search_count=1, last_searched_at=now))
    db.commit()


def enrich_products(db: Session, products: list[Product]) -> list[ProductResponse]:
    """Attach trust profiles, live Serial Vault / Gamepad Lab badges, and review aggregates."""
    if not products:
        return []

    product_ids = [p.id for p in products]
    profiles = {
        prof.product_id: prof
        for prof in db.query(ProductTrustProfile).filter(ProductTrustProfile.product_id.in_(product_ids)).all()
    }

    serials = {p.linked_serial_number for p in profiles.values() if p.linked_serial_number}
    cert_codes = {p.linked_cert_code for p in profiles.values() if p.linked_cert_code}

    devices_by_serial: dict[str, ConsoleVaultDevice] = {}
    chain_report = None
    tampered_event_ids: set[int] = set()
    if serials:
        devices = db.query(ConsoleVaultDevice).filter(ConsoleVaultDevice.serial_number.in_(serials)).all()
        devices_by_serial = {d.serial_number: d for d in devices}
        if devices:
            chain_report = verify_full_chain(db)
            tampered_event_ids = {item["event_id"] for item in chain_report["tampered_events"]}

    certs_by_code: dict[str, GamepadCertificate] = {}
    if cert_codes:
        certs = db.query(GamepadCertificate).filter(GamepadCertificate.cert_code.in_(cert_codes)).all()
        certs_by_code = {c.cert_code: c for c in certs}

    review_stats = {
        row[0]: (round(float(row[1] or 0.0), 2), int(row[2] or 0))
        for row in db.query(Review.product_id, func.avg(Review.rating), func.count(Review.id))
        .filter(Review.product_id.in_(product_ids))
        .group_by(Review.product_id)
        .all()
    }

    results: list[ProductResponse] = []
    for p in products:
        prof = profiles.get(p.id)
        vault_badge = None
        gamepad_badge = None

        if prof and prof.linked_serial_number:
            dev = devices_by_serial.get(prof.linked_serial_number)
            if dev:
                dev_ev_ids = {ev.id for ev in dev.events}
                is_clean_chain = bool(chain_report and chain_report["is_valid"] and not (dev_ev_ids & tampered_event_ids))
                vault_badge = VaultBadgeSummary(
                    serial_number=dev.serial_number,
                    status=dev.status,
                    chain_verified=is_clean_chain,
                    warranty_active=_warranty_active(dev.warranty_expiry),
                    model_name=dev.model_name,
                )

        if prof and prof.linked_cert_code:
            cert = certs_by_code.get(prof.linked_cert_code)
            if cert:
                gamepad_badge = GamepadBadgeSummary(
                    cert_code=cert.cert_code,
                    health_grade=cert.health_grade,
                    health_score=cert.health_score,
                    left_drift_pct=cert.left_drift_pct,
                    right_drift_pct=cert.right_drift_pct,
                    max_drift_pct=round(max(cert.left_drift_pct, cert.right_drift_pct), 2),
                )

        avg_rating, review_count = review_stats.get(p.id, (0.0, 0))
        results.append(
            ProductResponse(
                id=p.id,
                title=p.title,
                slug=p.slug,
                category=p.category,
                platform=p.platform,
                genres_tags=p.genres_tags,
                description=p.description,
                price_egp=p.price_egp,
                stock_qty=p.stock_qty,
                pegi_rating=p.pegi_rating,
                image_url=p.image_url,
                is_featured=p.is_featured,
                created_at=p.created_at,
                condition=prof.condition if prof else "NEW",
                condition_grade=prof.condition_grade if prof else "FACTORY_SEALED",
                warranty_months=prof.warranty_months if prof else 12,
                linked_serial_number=prof.linked_serial_number if prof else None,
                linked_cert_code=prof.linked_cert_code if prof else None,
                arabic_keywords=prof.arabic_keywords if prof else "",
                inspection_summary=prof.inspection_summary if prof else "",
                vault_badge=vault_badge,
                gamepad_badge=gamepad_badge,
                avg_rating=avg_rating,
                review_count=review_count,
            )
        )
    return results


def search_and_filter_products(
    db: Session,
    *,
    category: Optional[str] = None,
    platform: Optional[str] = None,
    condition: Optional[str] = None,
    pegi: Optional[str] = None,
    genre: Optional[str] = None,
    search: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    in_stock: Optional[bool] = None,
    sort: str = "featured",
    page: int = 1,
    limit: int = 100,
) -> tuple[list[ProductResponse], int]:
    """Query storefront catalog with multi-keyword bilingual search, facets, and sorting."""
    query = db.query(Product)
    if category:
        query = query.filter(Product.category.ilike(category.strip()))
    if platform:
        query = query.filter(Product.platform.ilike(platform.strip()))
    if pegi:
        query = query.filter(Product.pegi_rating.ilike(pegi.strip()))
    if genre:
        query = query.filter(Product.genres_tags.ilike(f"%{genre.strip()}%"))
    if min_price is not None:
        query = query.filter(Product.price_egp >= min_price)
    if max_price is not None:
        query = query.filter(Product.price_egp <= max_price)
    if in_stock:
        query = query.filter(Product.stock_qty > 0)

    candidates = query.order_by(Product.id.asc()).all()
    profiles = {
        prof.product_id: prof
        for prof in db.query(ProductTrustProfile).all()
    }

    if condition:
        norm_cond = condition.strip().upper()
        candidates = [
            p for p in candidates
            if (profiles[p.id].condition.upper() if p.id in profiles else "NEW") == norm_cond
        ]

    if search and search.strip():
        candidates = [
            p for p in candidates
            if _matches_search(_product_haystack(p, profiles.get(p.id)), search)
        ]
        if not candidates:
            record_search_gap(db, search)

    enriched = enrich_products(db, candidates)

    sort_key = (sort or "featured").strip().lower()
    if sort_key == "price_asc":
        enriched.sort(key=lambda item: (item.price_egp, item.id))
    elif sort_key == "price_desc":
        enriched.sort(key=lambda item: (-item.price_egp, item.id))
    elif sort_key == "newest":
        enriched.sort(key=lambda item: (-item.id,))
    elif sort_key == "rating":
        enriched.sort(key=lambda item: (-item.avg_rating, -item.review_count, item.id))
    else:
        enriched.sort(key=lambda item: (not item.is_featured, item.condition != "VERIFIED_PRE_OWNED", item.id))

    total = len(enriched)
    safe_page = max(1, page)
    safe_limit = max(1, min(100, limit))
    start = (safe_page - 1) * safe_limit
    return enriched[start : start + safe_limit], total


def get_catalog_facets(db: Session) -> CatalogFacetsResponse:
    """Return distinct categories, platforms, PEGI ratings, genres, and EGP price bounds."""
    products = db.query(Product).all()
    profiles = db.query(ProductTrustProfile).all()
    conditions = sorted({p.condition for p in profiles} | {"NEW"})
    genres: set[str] = set()
    for p in products:
        for tag in p.genres_tags.split():
            if len(tag.strip()) > 1:
                genres.add(tag.strip())
    prices = [p.price_egp for p in products] or [0.0]
    return CatalogFacetsResponse(
        categories=sorted({p.category for p in products}),
        platforms=sorted({p.platform for p in products}),
        pegi_ratings=sorted({p.pegi_rating for p in products}),
        conditions=conditions,
        genres=sorted(genres),
        min_price_egp=min(prices),
        max_price_egp=max(prices),
    )


def compare_two_products(db: Session, left_id: int, right_id: int) -> ProductCompareResponse:
    """Build a structured side-by-side comparison payload for two storefront products."""
    if left_id == right_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Choose two distinct products to compare.",
        )
    left_model = db.query(Product).filter(Product.id == left_id).first()
    right_model = db.query(Product).filter(Product.id == right_id).first()
    if not left_model or not right_model:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="One or both products were not found.")

    enriched = enrich_products(db, [left_model, right_model])
    left, right = enriched[0], enriched[1]

    cheaper_id = left.id if left.price_egp < right.price_egp else (right.id if right.price_egp < left.price_egp else None)
    higher_stock_id = left.id if left.stock_qty > right.stock_qty else (right.id if right.stock_qty > left.stock_qty else None)

    def _vault_str(p: ProductResponse) -> str:
        if not p.vault_badge:
            return "Factory Retail"
        return f"{p.vault_badge.status} ({p.vault_badge.serial_number})"

    def _gamepad_str(p: ProductResponse) -> str:
        if not p.gamepad_badge:
            return "N/A"
        return f"Grade {p.gamepad_badge.health_grade} · {p.gamepad_badge.max_drift_pct}% Drift"

    rows = [
        ComparisonRow(
            attribute="Price (EGP)",
            left_value=f"{left.price_egp:,.0f} EGP",
            right_value=f"{right.price_egp:,.0f} EGP",
            highlight="left" if cheaper_id == left.id else ("right" if cheaper_id == right.id else None),
        ),
        ComparisonRow(attribute="Platform", left_value=left.platform, right_value=right.platform),
        ComparisonRow(attribute="Category", left_value=left.category, right_value=right.category),
        ComparisonRow(
            attribute="Condition",
            left_value=f"{left.condition.replace('_', ' ')} ({left.condition_grade})",
            right_value=f"{right.condition.replace('_', ' ')} ({right.condition_grade})",
        ),
        ComparisonRow(attribute="PEGI Rating", left_value=left.pegi_rating, right_value=right.pegi_rating),
        ComparisonRow(attribute="Genres / Tags", left_value=left.genres_tags or "—", right_value=right.genres_tags or "—"),
        ComparisonRow(
            attribute="Stock Available",
            left_value=f"{left.stock_qty} units",
            right_value=f"{right.stock_qty} units",
            highlight="left" if higher_stock_id == left.id else ("right" if higher_stock_id == right.id else None),
        ),
        ComparisonRow(attribute="Warranty", left_value=f"{left.warranty_months} months", right_value=f"{right.warranty_months} months"),
        ComparisonRow(attribute="Serial Vault Provenance", left_value=_vault_str(left), right_value=_vault_str(right)),
        ComparisonRow(attribute="Gamepad Lab Telemetry", left_value=_gamepad_str(left), right_value=_gamepad_str(right)),
        ComparisonRow(
            attribute="Customer Rating",
            left_value=f"{left.avg_rating:.1f}/5 ({left.review_count})" if left.review_count else "No reviews yet",
            right_value=f"{right.avg_rating:.1f}/5 ({right.review_count})" if right.review_count else "No reviews yet",
        ),
    ]

    return ProductCompareResponse(
        left=left,
        right=right,
        cheaper_product_id=cheaper_id,
        higher_stock_product_id=higher_stock_id,
        rows=rows,
    )


def list_product_reviews(db: Session, product_id: int) -> list[ReviewResponse]:
    """List reviews for a product ordered newest first."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    reviews = db.query(Review).filter(Review.product_id == product_id).order_by(Review.id.desc()).all()
    user_ids = {r.user_id for r in reviews}
    users = {u.id: u.full_name for u in db.query(User).filter(User.id.in_(user_ids)).all()} if user_ids else {}
    return [
        ReviewResponse(
            id=r.id,
            product_id=r.product_id,
            user_id=r.user_id,
            author_name=users.get(r.user_id, "PlayGrid Gamer"),
            rating=r.rating,
            title=r.title,
            comment=r.comment,
            verified_purchase=r.verified_purchase,
            created_at=r.created_at,
        )
        for r in reviews
    ]


def create_product_review(
    db: Session,
    *,
    product_id: int,
    user: User,
    rating: int,
    title: str,
    comment: str,
) -> ReviewResponse:
    """Create a product review and verify purchase history via orders/order_items."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    has_bought = (
        db.query(OrderItem.id)
        .join(Order, Order.id == OrderItem.order_id)
        .filter(Order.user_id == user.id, OrderItem.product_id == product_id)
        .first()
        is not None
    )

    review = Review(
        user_id=user.id,
        product_id=product_id,
        rating=rating,
        title=title.strip(),
        comment=comment.strip(),
        verified_purchase=has_bought,
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    return ReviewResponse(
        id=review.id,
        product_id=review.product_id,
        user_id=review.user_id,
        author_name=user.full_name,
        rating=review.rating,
        title=review.title,
        comment=review.comment,
        verified_purchase=review.verified_purchase,
        created_at=review.created_at,
    )


def get_user_wishlist(db: Session, user_id: int) -> list[dict]:
    """Return enriched wishlist items for the current user."""
    rows = db.query(Wishlist).filter(Wishlist.user_id == user_id).order_by(Wishlist.id.desc()).all()
    if not rows:
        return []
    products = db.query(Product).filter(Product.id.in_([r.product_id for r in rows])).all()
    price_map = {p.id: float(p.price_egp) for p in products}
    enriched_map = {p.id: p for p in enrich_products(db, products)}
    items = []
    for r in rows:
        if r.product_id not in enriched_map:
            continue
        current = price_map.get(r.product_id, 0.0)
        baseline = float(r.price_at_add_egp) if r.price_at_add_egp is not None else current
        drop = round(max(0.0, baseline - current), 2)
        items.append(
            {
                "id": r.id,
                "product_id": r.product_id,
                "created_at": r.created_at,
                "product": enriched_map[r.product_id],
                "price_at_add_egp": round(baseline, 2),
                "current_price_egp": round(current, 2),
                "price_drop_egp": drop,
                "price_drop_pct": round((drop / baseline) * 100, 1) if baseline > 0 and drop > 0 else 0.0,
                "has_price_drop": drop > 0,
            }
        )
    return items


def add_to_wishlist(db: Session, user_id: int, product_id: int) -> tuple[bool, str]:
    """Add product to user's wishlist idempotently."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    existing = db.query(Wishlist).filter(Wishlist.user_id == user_id, Wishlist.product_id == product_id).first()
    if existing:
        return True, f"'{product.title}' is already in your wishlist."
    db.add(Wishlist(user_id=user_id, product_id=product_id, price_at_add_egp=product.price_egp))
    db.commit()
    return True, f"Saved '{product.title}' to your wishlist."


def remove_from_wishlist(db: Session, user_id: int, product_id: int) -> tuple[bool, str]:
    """Remove product from user's wishlist if present."""
    existing = db.query(Wishlist).filter(Wishlist.user_id == user_id, Wishlist.product_id == product_id).first()
    if not existing:
        return False, "Item was not in your wishlist."
    db.delete(existing)
    db.commit()
    return False, "Removed item from your wishlist."
