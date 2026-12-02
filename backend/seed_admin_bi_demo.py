"""Role 4 — Admin BI demo data (orders, returns, search gaps, recommendation logs).

Run AFTER ``python seed.py`` (needs its users & products). Does not modify seed.py,
products, or stock levels.

    python seed_admin_bi_demo.py           # add demo data (skips if already present)
    python seed_admin_bi_demo.py --reset   # remove previous demo data, then add it again
    python seed_admin_bi_demo.py --clear   # remove demo data only
"""
import argparse
import json
import random
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.database import SessionLocal, init_db
from app.models.commerce import (
    Coupon,
    Order,
    OrderStatusEvent,
    OrderItem,
    Product,
    RecommendationLog,
    ReturnRequest,
    SearchGap,
)
from app.models.user import User
from app.services.admin_bi_service import log_search_gap, normalize_query, recommend_products

DEMO_PREFIX = "PG-BI-DEMO-"
ORDER_COUNT = 60
DAYS = 30

FLOW = ["PLACED", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"]
PAYMENT_WEIGHTS = {"COD": 0.55, "INSTAPAY": 0.25, "VODAFONE_CASH": 0.20}

RETURN_REASONS = [
    "Disc arrived scratched / الاسطوانة وصلت مخدوشة",
    "Controller drift on left stick / الدراع بيشد لوحده",
    "Wrong region edition delivered",
    "Ordered by mistake, still sealed / اتطلب بالغلط ولسه متقفل",
    "Box damaged during shipping / الكرتونة وصلت مضروبة",
]
RETURN_PLAN = ["PENDING", "PENDING", "PENDING", "APPROVED", "APPROVED", "REJECTED", "REFUNDED", "REFUNDED"]

SEARCH_GAPS = {
    "gta vi": 41,
    "fc 26": 33,
    "جي تي اي 6": 27,
    "death stranding 2": 18,
    "ghost of yotei": 15,
    "silent hill f": 12,
    "nintendo switch 2": 11,
    "minecraft ps5": 9,
    "assassin's creed shadows": 8,
    "باتمان": 6,
    "ps vr2": 5,
    "it takes two ps4": 3,
}

RECOMMENDATION_QUERIES = [
    "football game for PS5 under 2000",
    "عايز لعبة كورة اتنين تحت ٢٠٠٠ جنيه",
    "open world rpg around 2500",
    "racing game 3k",
    "family co-op game for kids",
    "لعبة قتال للبلايستيشن 5",
    "something scary horror under 1500",
    "دراع ps5",
    "superhero action ps5",
    "shooter fps under 3000",
]


def clear_demo_data(db: Session) -> None:
    orders = db.query(Order).filter(Order.order_number.like(f"{DEMO_PREFIX}%")).all()
    order_ids = [o.id for o in orders]
    removed_returns = 0
    if order_ids:
        removed_returns = (
            db.query(ReturnRequest).filter(ReturnRequest.order_id.in_(order_ids)).delete(synchronize_session=False)
        )
    for order in orders:
        db.delete(order)  # cascades items + timeline
    removed_gaps = db.query(SearchGap).filter(SearchGap.query_text.in_([normalize_query(q) for q in [*SEARCH_GAPS, *RECOMMENDATION_QUERIES]])).delete(
        synchronize_session=False
    )
    removed_logs = db.query(RecommendationLog).filter(
        RecommendationLog.query_text.in_(RECOMMENDATION_QUERIES)
    ).delete(synchronize_session=False)
    db.commit()
    print(f"[clear] orders={len(orders)} returns={removed_returns} search_gaps={removed_gaps} rec_logs={removed_logs}")


def _pick_status(rng: random.Random, days_ago: int) -> str:
    if rng.random() < 0.05:
        return "CANCELLED"
    if days_ago >= 7:
        return "DELIVERED"
    if days_ago >= 4:
        return rng.choice(["SHIPPED", "DELIVERED", "DELIVERED"])
    if days_ago >= 2:
        return rng.choice(["PACKED", "SHIPPED", "CONFIRMED"])
    return rng.choice(["PLACED", "CONFIRMED"])


def _payment_reference(rng: random.Random, method: str) -> str:
    if method == "INSTAPAY":
        return f"IPN-{rng.randint(10_000_000, 99_999_999)}"
    if method == "VODAFONE_CASH":
        return f"VFC-010{rng.randint(10_000_000, 99_999_999)}"
    return ""


def seed_orders(db: Session, rng: random.Random, customers: list[User], products: list[Product]) -> list[Order]:
    now = datetime.now(timezone.utc)
    coupon = db.query(Coupon).filter(Coupon.code == "PLAY10").first()
    games = [p for p in products if p.category == "Games"] or products
    others = [p for p in products if p.category != "Games"]
    orders: list[Order] = []

    for n in range(1, ORDER_COUNT + 1):
        days_ago = min(DAYS - 1, int(rng.triangular(0, DAYS, 4)))  # more recent orders → upward trend
        created = (now - timedelta(days=days_ago)).replace(
            hour=rng.randint(10, 23), minute=rng.randint(0, 59), second=0, microsecond=0
        )
        if created > now:
            created = now - timedelta(minutes=rng.randint(5, 120))
        customer = rng.choice(customers)
        method = rng.choices(list(PAYMENT_WEIGHTS), weights=list(PAYMENT_WEIGHTS.values()))[0]
        status = _pick_status(rng, days_ago)

        basket = rng.sample(games, k=rng.choice([1, 1, 1, 2, 2, 3]))
        if others and rng.random() < 0.3:
            basket.append(rng.choice(others))
        lines = [(p, 1 if p.category != "Games" else rng.choice([1, 1, 2])) for p in basket]
        subtotal = round(sum(p.price_egp * q for p, q in lines), 2)
        use_coupon = coupon is not None and subtotal >= coupon.min_order_egp and rng.random() < 0.25
        discount = round(subtotal * coupon.discount_value / 100, 2) if use_coupon else 0.0

        order = Order(
            order_number=f"{DEMO_PREFIX}{n:04d}",
            user_id=customer.id,
            coupon_id=coupon.id if use_coupon else None,
            subtotal_egp=subtotal,
            discount_egp=discount,
            total_egp=round(subtotal - discount, 2),
            payment_method=method,
            payment_reference=_payment_reference(rng, method),
            status=status,
            shipping_snapshot_json=json.dumps(
                {"name": customer.full_name, "city": customer.city, "address": customer.shipping_address},
                ensure_ascii=False,
            ),
            created_at=created,
        )
        for product, qty in lines:
            order.items.append(OrderItem(product_id=product.id, quantity=qty, unit_price_egp=product.price_egp))

        steps = ["PLACED", "CANCELLED"] if status == "CANCELLED" else FLOW[: FLOW.index(status) + 1]
        for i, step in enumerate(steps):
            order.timeline.append(
                OrderStatusEvent(status=step, note=f"Demo: {step.lower()}",
                                 created_at=min(created + timedelta(hours=18 * i), datetime.now(timezone.utc)))
            )
        db.add(order)
        orders.append(order)

    db.flush()
    return orders


def seed_returns(db: Session, rng: random.Random, orders: list[Order]) -> int:
    delivered = [o for o in orders if o.status == "DELIVERED"]
    rng.shuffle(delivered)
    for order, status in zip(delivered, RETURN_PLAN):
        created = order.created_at + timedelta(days=rng.randint(2, 5))
        db.add(
            ReturnRequest(
                order_id=order.id,
                user_id=order.user_id,
                reason=rng.choice(RETURN_REASONS),
                status=status,
                admin_notes="" if status == "PENDING" else f"Demo: return {status.lower()}",
                created_at=min(created, datetime.now(timezone.utc)),
            )
        )
        if status in ("PENDING", "APPROVED"):
            order.status = "RETURN_REQUESTED"
        elif status == "REFUNDED":
            order.status = "REFUNDED"
        order.timeline.append(OrderStatusEvent(status=f"RETURN_{status}", note="Demo return workflow"))
    db.flush()
    return min(len(delivered), len(RETURN_PLAN))


def seed_search_gaps(db: Session) -> None:
    for query, count in SEARCH_GAPS.items():
        gap = log_search_gap(db, query, commit=False)
        gap.search_count = count
        gap.last_searched_at = datetime.now(timezone.utc) - timedelta(hours=count)
    db.flush()


def seed_recommendation_logs(db: Session, customers: list[User], rng: random.Random) -> None:
    for query in RECOMMENDATION_QUERIES:
        user = rng.choice(customers + [None])
        recommend_products(db, query_text=query, user_id=user.id if user else None)


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed Role 4 Admin BI demo data.")
    parser.add_argument("--reset", action="store_true", help="remove previous demo data first")
    parser.add_argument("--clear", action="store_true", help="remove demo data and exit")
    args = parser.parse_args()

    init_db()
    db = SessionLocal()
    try:
        if args.clear or args.reset:
            clear_demo_data(db)
            if args.clear:
                return

        if db.query(Order).filter(Order.order_number.like(f"{DEMO_PREFIX}%")).first():
            print("[skip] Demo BI data already exists. Use --reset to regenerate it.")
            return

        customers = db.query(User).filter(User.role == "customer").all()
        products = db.query(Product).all()
        if not customers or not products:
            print("[error] No customers/products found. Run `python seed.py` first.")
            return

        rng = random.Random(2026)
        orders = seed_orders(db, rng, customers, products)
        returns = seed_returns(db, rng, orders)
        seed_search_gaps(db)
        db.commit()
        seed_recommendation_logs(db, customers, rng)  # commits per query

        revenue = sum(o.total_egp for o in orders if o.status not in ("CANCELLED", "REFUNDED"))
        print(
            f"[ok] orders={len(orders)} returns={returns} search_gaps={len(SEARCH_GAPS)} "
            f"rec_logs={len(RECOMMENDATION_QUERIES)} gmv~{revenue:,.0f} EGP"
        )
    finally:
        db.close()


if __name__ == "__main__":
    main()
