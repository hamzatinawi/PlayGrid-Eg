"""Role 4 — Admin BI & Analytics domain services.

Pure helpers used by ``app/routers/admin_bi.py``: KPI aggregation, revenue time-series,
search-gap logging, and the content/budget-based recommendation engine.
"""
import json
import re
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from sqlalchemy.orm import Session

from app.models.commerce import Order, OrderItem, Product, RecommendationLog, ReturnRequest, SearchGap

LOW_STOCK_THRESHOLD = 5
NON_REVENUE_STATUSES = {"CANCELLED", "REFUNDED"}
ORDER_STATUSES = [
    "PLACED",
    "CONFIRMED",
    "PACKED",
    "DIAGNOSTIC_VERIFIED",
    "SHIPPED",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
    "RETURN_REQUESTED",
    "CANCELLED",
    "REFUNDED",
]
RETURN_STATUSES = ["PENDING", "APPROVED", "REJECTED", "REFUNDED"]


# ---------------------------------------------------------------------------
# Time helpers
# ---------------------------------------------------------------------------

def as_aware(value: Optional[datetime]) -> Optional[datetime]:
    """SQLite returns naive datetimes; treat them as UTC so comparisons are safe."""
    if value is None:
        return None
    return value if value.tzinfo else value.replace(tzinfo=timezone.utc)


def window_start(days: int, now: Optional[datetime] = None) -> datetime:
    now = now or datetime.now(timezone.utc)
    return (now - timedelta(days=days - 1)).replace(hour=0, minute=0, second=0, microsecond=0)


def orders_in_window(db: Session, days: int) -> list[Order]:
    start = window_start(days)
    return [o for o in db.query(Order).all() if as_aware(o.created_at) >= start]


# ---------------------------------------------------------------------------
# PG-401 — Overview KPIs & revenue series
# ---------------------------------------------------------------------------

def build_overview(db: Session, days: int = 30, low_stock_threshold: int = LOW_STOCK_THRESHOLD) -> dict[str, Any]:
    orders = orders_in_window(db, days)
    revenue_orders = [o for o in orders if o.status not in NON_REVENUE_STATUSES]
    order_ids = [o.id for o in revenue_orders]

    gmv = round(sum(o.total_egp for o in revenue_orders), 2)
    discounts = round(sum(o.discount_egp for o in revenue_orders), 2)
    order_count = len(revenue_orders)
    customers = {o.user_id for o in revenue_orders}
    per_customer: dict[int, int] = defaultdict(int)
    for o in revenue_orders:
        per_customer[o.user_id] += 1
    repeat_customers = sum(1 for c in per_customer.values() if c > 1)

    products = {p.id: p for p in db.query(Product).all()}
    items = db.query(OrderItem).filter(OrderItem.order_id.in_(order_ids)).all() if order_ids else []

    platform_rev: dict[str, float] = defaultdict(float)
    category_rev: dict[str, float] = defaultdict(float)
    product_stats: dict[int, dict[str, float]] = defaultdict(lambda: {"units": 0, "revenue": 0.0})
    units_sold = 0
    for it in items:
        line = it.quantity * it.unit_price_egp
        prod = products.get(it.product_id)
        platform_rev[prod.platform if prod else "Unknown"] += line
        category_rev[prod.category if prod else "Unknown"] += line
        product_stats[it.product_id]["units"] += it.quantity
        product_stats[it.product_id]["revenue"] += line
        units_sold += it.quantity

    payment_rev: dict[str, dict[str, float]] = defaultdict(lambda: {"orders": 0, "revenue": 0.0})
    for o in revenue_orders:
        payment_rev[o.payment_method]["orders"] += 1
        payment_rev[o.payment_method]["revenue"] += o.total_egp

    status_counts: dict[str, int] = defaultdict(int)
    for o in orders:
        status_counts[o.status] += 1

    returns = db.query(ReturnRequest).all()
    returns_in_window = [r for r in returns if as_aware(r.created_at) >= window_start(days)]
    pending_returns = sum(1 for r in returns if r.status == "PENDING")

    top_products = sorted(product_stats.items(), key=lambda kv: kv[1]["revenue"], reverse=True)[:5]

    def _breakdown(d: dict[str, float]) -> list[dict[str, Any]]:
        return [
            {"name": k, "revenue_egp": round(v, 2)}
            for k, v in sorted(d.items(), key=lambda kv: kv[1], reverse=True)
        ]

    return {
        "window_days": days,
        "gmv_egp": gmv,
        "discounts_egp": discounts,
        "order_count": order_count,
        "avg_order_value_egp": round(gmv / order_count, 2) if order_count else 0.0,
        "units_sold": units_sold,
        "unique_customers": len(customers),
        "repeat_customer_rate": round(repeat_customers / len(customers), 4) if customers else 0.0,
        "return_rate": round(len(returns_in_window) / len(orders), 4) if orders else 0.0,
        "pending_returns": pending_returns,
        "low_stock_count": db.query(Product).filter(Product.stock_qty <= low_stock_threshold).count(),
        "open_search_gaps": db.query(SearchGap).count(),
        "platform_breakdown": _breakdown(platform_rev),
        "category_breakdown": _breakdown(category_rev),
        "payment_method_breakdown": [
            {"name": k, "orders": int(v["orders"]), "revenue_egp": round(v["revenue"], 2)}
            for k, v in sorted(payment_rev.items(), key=lambda kv: kv[1]["revenue"], reverse=True)
        ],
        "status_breakdown": [{"name": k, "orders": v} for k, v in sorted(status_counts.items())],
        "top_products": [
            {
                "product_id": pid,
                "title": products[pid].title if pid in products else f"#{pid}",
                "units": int(stats["units"]),
                "revenue_egp": round(stats["revenue"], 2),
            }
            for pid, stats in top_products
        ],
    }


def build_revenue_series(db: Session, days: int = 30) -> list[dict[str, Any]]:
    """Daily GMV + order count, zero-filled so charts render a continuous axis."""
    start = window_start(days)
    buckets: dict[str, dict[str, float]] = {}
    for i in range(days):
        day = (start + timedelta(days=i)).date().isoformat()
        buckets[day] = {"revenue_egp": 0.0, "orders": 0}
    for o in orders_in_window(db, days):
        if o.status in NON_REVENUE_STATUSES:
            continue
        day = as_aware(o.created_at).date().isoformat()
        if day in buckets:
            buckets[day]["revenue_egp"] += o.total_egp
            buckets[day]["orders"] += 1
    return [
        {"date": day, "revenue_egp": round(v["revenue_egp"], 2), "orders": int(v["orders"])}
        for day, v in buckets.items()
    ]


# ---------------------------------------------------------------------------
# PG-405 — Search-gap logging (Role 4 owned; independent of Role 2 catalog code)
# ---------------------------------------------------------------------------

def normalize_query(text: str) -> str:
    cleaned = re.sub(r"\s+", " ", (text or "").strip().lower())
    return cleaned[:160]


def log_search_gap(db: Session, query_text: str, *, commit: bool = True) -> Optional[SearchGap]:
    """Upsert a zero-result search into ``search_gaps`` (increments ``search_count``).

    Safe to call from any module that runs a search and finds nothing. Queries shorter
    than 2 characters are ignored. Returns the row, or ``None`` if the query was ignored.
    """
    cleaned = normalize_query(query_text)
    if len(cleaned) < 2:
        return None
    now = datetime.now(timezone.utc)
    gap = db.query(SearchGap).filter(SearchGap.query_text == cleaned).first()
    if gap:
        gap.search_count += 1
        gap.last_searched_at = now
    else:
        gap = SearchGap(query_text=cleaned, search_count=1, last_searched_at=now)
        db.add(gap)
    if commit:
        db.commit()
        db.refresh(gap)
    else:
        db.flush()
    return gap


# ---------------------------------------------------------------------------
# PG-404 — Content / budget-based recommendation engine
# ---------------------------------------------------------------------------

_ARABIC_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789")

# Canonical genre tag -> keywords (English + Egyptian Arabic) that signal it.
GENRE_KEYWORDS: dict[str, list[str]] = {
    "football": ["football", "soccer", "fifa", "fc", "pes", "efootball", "كوره", "كرة", "كره", "فيفا", "بيس"],
    "basketball": ["basketball", "nba", "باسكت", "سله"],
    "sports": ["sport", "sports", "رياضه", "رياضة"],
    "racing": ["racing", "race", "cars", "car", "driving", "عربيات", "سباق", "عربية"],
    "fighting": ["fighting", "fight", "tekken", "mortal", "قتال", "ضرب", "تيكن"],
    "shooter": ["shooter", "fps", "shooting", "cod", "call of duty", "ضرب نار", "حرب", "تصويب"],
    "rpg": ["rpg", "role playing", "role-playing", "ار بي جي"],
    "open-world": ["open world", "open-world", "openworld", "عالم مفتوح"],
    "co-op": ["co-op", "coop", "couch", "two player", "2 player", "split screen", "split-screen", "multiplayer",
              "اتنين", "اثنين", "مع صاحبي", "مع اصحابي", "جماعي", "تعاوني"],
    "family": ["family", "kids", "kid", "children", "اطفال", "أطفال", "عيال", "عائلي", "للعيله", "للعيلة"],
    "adventure": ["adventure", "مغامرة", "مغامره"],
    "action": ["action", "اكشن", "أكشن"],
    "horror": ["horror", "scary", "رعب"],
    "story-rich": ["story", "story-rich", "narrative", "قصة", "قصه"],
    "platformer": ["platformer", "platform"],
    "superhero": ["superhero", "spider", "marvel", "سبايدر", "بطل خارق"],
    "fantasy": ["fantasy", "magic", "wizard", "سحر", "خيال"],
}
CATEGORY_KEYWORDS: dict[str, list[str]] = {
    "Accessories": ["controller", "headset", "accessory", "accessories", "دراع", "دراعات", "سماعة", "سماعه", "اكسسوار"],
    "Consoles": ["console", "جهاز", "بلايستيشن جهاز"],
}
PLATFORM_PATTERNS = {
    "PS5": re.compile(r"\b(ps\s?5|playstation\s?5)\b|بلاي\s?5|بلايستيشن\s?5"),
    "PS4": re.compile(r"\b(ps\s?4|playstation\s?4)\b|بلاي\s?4|بلايستيشن\s?4"),
}
_STOPWORDS = {
    "the", "and", "for", "with", "under", "below", "less", "than", "max", "budget", "egp", "le", "pounds",
    "game", "games", "want", "need", "looking", "something", "good", "best", "cheap", "play", "ps5", "ps4",
    "playstation", "edition", "about", "around", "like", "some", "any", "recommend", "please",
    "anything", "new", "nice", "fun", "top", "show", "give", "suggest", "what", "which", "can",
}
_BUDGET_RE = re.compile(r"(\d[\d,]*(?:\.\d+)?)\s*(k\b|الف|ألف|آلاف|الاف)?")


def _normalize_ar(text: str) -> str:
    text = text.lower().translate(_ARABIC_DIGITS)
    for src, dst in (("أ", "ا"), ("إ", "ا"), ("آ", "ا"), ("ة", "ه"), ("ى", "ي")):
        text = text.replace(src, dst)
    return text


def _contains_keyword(text: str, keyword: str) -> bool:
    kw = _normalize_ar(keyword)
    if re.fullmatch(r"[a-z0-9 \-]+", kw):
        return re.search(rf"(?<![a-z0-9]){re.escape(kw)}(?![a-z0-9])", text) is not None
    return kw in text


def extract_budget(text: str) -> Optional[int]:
    """Pull an EGP budget from free text, e.g. "under 2000", "2,500 EGP", "3k", "تحت ٢٠٠٠ جنيه"."""
    norm = _normalize_ar(text)
    for pattern in PLATFORM_PATTERNS.values():
        norm = pattern.sub(" ", norm)
    candidates: list[int] = []
    for number, suffix in _BUDGET_RE.findall(norm):
        try:
            value = float(number.replace(",", ""))
        except ValueError:
            continue
        if suffix:
            value *= 1000
        if value >= 100:
            candidates.append(int(value))
    return max(candidates) if candidates else None


def extract_intent(text: str) -> dict[str, Any]:
    norm = _normalize_ar(text)
    genres = [g for g, kws in GENRE_KEYWORDS.items() if any(_contains_keyword(norm, k) for k in kws)]
    categories = [c for c, kws in CATEGORY_KEYWORDS.items() if any(_contains_keyword(norm, k) for k in kws)]
    platform = next((p for p, pat in PLATFORM_PATTERNS.items() if pat.search(norm)), None)
    return {"genres": genres, "categories": categories, "platform": platform}


def recommend_products(
    db: Session,
    *,
    query_text: str,
    budget_egp: Optional[int] = None,
    platform: Optional[str] = None,
    genres: Optional[list[str]] = None,
    limit: int = 6,
    user_id: Optional[int] = None,
) -> dict[str, Any]:
    """Score in-stock products by genre/category/platform match within budget and log the request."""
    intent = extract_intent(query_text)
    budget = budget_egp if budget_egp is not None else extract_budget(query_text)
    wanted_platform = (platform or intent["platform"] or "").upper() or None
    wanted_genres = [g.lower() for g in (genres or [])] or intent["genres"]
    wanted_categories = intent["categories"]
    norm_query = _normalize_ar(query_text)
    query_tokens = {t for t in re.findall(r"[a-z0-9]{3,}", norm_query) if t not in _STOPWORDS and not t.isdigit()}

    scored: list[tuple[float, Product, list[str]]] = []
    for product in db.query(Product).filter(Product.stock_qty > 0).all():
        if budget is not None and product.price_egp > budget:
            continue
        if wanted_platform and product.platform.upper() != wanted_platform:
            continue
        if wanted_categories and product.category not in wanted_categories:
            continue
        tags = _normalize_ar(product.genres_tags)
        reasons: list[str] = []
        score = 0.0
        matched = [g for g in wanted_genres if g in tags]
        if matched:
            score += 3.0 * len(matched)
            reasons.append("Matches " + ", ".join(matched))
        title_hits = [t for t in query_tokens if t in _normalize_ar(product.title)]
        if title_hits:
            score += 2.0 * len(title_hits)
            reasons.append("Title match")
        if wanted_genres and not matched and not title_hits:
            continue
        # A specific title we don't carry (e.g. "silent hill") is a catalog gap — don't pad it
        # with unrelated games just because a budget or platform was also given.
        if not wanted_genres and not wanted_categories and query_tokens and not title_hits:
            continue
        if budget:
            # Prefer items that use the budget well rather than the cheapest item.
            score += 1.0 - abs(budget - product.price_egp) / budget * 0.5
            reasons.append(f"Within {budget:,} EGP budget")
        if product.is_featured:
            score += 0.3
        if wanted_platform:
            reasons.append(f"For {wanted_platform}")
        scored.append((score, product, reasons))

    scored.sort(key=lambda s: (s[0], s[1].stock_qty), reverse=True)
    top = scored[: max(1, min(limit, 20))]

    results = [
        {
            "product_id": p.id,
            "title": p.title,
            "slug": p.slug,
            "category": p.category,
            "platform": p.platform,
            "genres_tags": p.genres_tags,
            "price_egp": p.price_egp,
            "stock_qty": p.stock_qty,
            "image_url": p.image_url,
            "score": round(score, 3),
            "reasons": reasons,
        }
        for score, p, reasons in top
    ]

    db.add(
        RecommendationLog(
            user_id=user_id,
            query_text=query_text[:2000],
            extracted_budget_egp=budget,
            recommended_product_ids=json.dumps([r["product_id"] for r in results]),
        )
    )
    if not results:
        log_search_gap(db, query_text, commit=False)
    db.commit()

    return {
        "query": query_text,
        "extracted_budget_egp": budget,
        "detected_platform": wanted_platform,
        "detected_genres": wanted_genres,
        "detected_categories": wanted_categories,
        "results": results,
    }
