"""Role 4 — Admin BI & Analytics QA suite (PG-401 … PG-405)."""
from datetime import datetime, timedelta, timezone

import pytest

from app.models.commerce import (
    Order,
    OrderItem,
    OrderStatusEvent,
    Product,
    RecommendationLog,
    ReturnRequest,
    SearchGap,
)
from app.models.user import AuditLog, User
from app.services.admin_bi_service import extract_budget, extract_intent, log_search_gap
from tests.conftest import login_and_get_headers

ADMIN = ("admin@playgrid.eg", "Admin@123")
INVENTORY = ("inventory@playgrid.eg", "Inv@123")
CUSTOMER = ("ahmed@playgrid.eg", "Gamer@123")


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

def _product(title, platform, tags, price, stock, category="Games"):
    slug = title.lower().replace(" ", "-").replace(":", "")
    return Product(
        title=title, slug=slug, category=category, platform=platform, genres_tags=tags,
        description=f"{title} description", price_egp=price, stock_qty=stock,
    )


@pytest.fixture()
def bi_data(test_db_session):
    db = test_db_session
    products = [
        _product("EA Sports FC 25", "PS5", "Sports Football Multiplayer Co-op", 2650.0, 18),
        _product("EA Sports FC 24", "PS5", "Sports Football Multiplayer Co-op", 1450.0, 2),
        _product("eFootball PES 2021", "PS4", "Sports Football Multiplayer Co-op", 950.0, 5),
        _product("Marvel's Spider-Man 2", "PS5", "Action Adventure Open-World Superhero", 2850.0, 0),
        _product("DualSense Controller", "PS5", "Controller Accessory Hardware", 3650.0, 6, "Accessories"),
    ]
    db.add_all(products)
    db.flush()

    ahmed = db.query(User).filter(User.email == "ahmed@playgrid.eg").one()
    omar = db.query(User).filter(User.email == "omar@playgrid.eg").one()
    now = datetime.now(timezone.utc)

    def _order(number, user, total, status, days_ago, product, qty, method="COD"):
        order = Order(
            order_number=number, user_id=user.id, subtotal_egp=total, total_egp=total,
            payment_method=method, status=status, created_at=now - timedelta(days=days_ago),
        )
        order.items.append(OrderItem(product_id=product.id, quantity=qty, unit_price_egp=total / qty))
        order.timeline.append(OrderStatusEvent(status="PLACED", note="Order placed"))
        db.add(order)
        return order

    o1 = _order("PG-T-0001", ahmed, 1000.0, "DELIVERED", 1, products[2], 1)
    o2 = _order("PG-T-0002", omar, 2000.0, "SHIPPED", 2, products[4], 1, "INSTAPAY")
    _order("PG-T-0003", ahmed, 500.0, "CANCELLED", 3, products[1], 1)
    db.flush()

    rr = ReturnRequest(order_id=o1.id, user_id=ahmed.id, reason="Disc scratched")
    db.add(rr)
    db.commit()
    return {"products": products, "orders": [o1, o2], "return": rr}


# ---------------------------------------------------------------------------
# RBAC
# ---------------------------------------------------------------------------

ADMIN_GETS = [
    "/api/admin/bi/overview",
    "/api/admin/bi/revenue-series",
    "/api/admin/bi/low-stock",
    "/api/admin/bi/search-gaps",
    "/api/admin/bi/recommendation-logs",
    "/api/admin/orders",
    "/api/admin/orders/export.csv",
    "/api/admin/returns",
]


def test_customer_is_forbidden_from_admin_bi(client, bi_data):
    headers = login_and_get_headers(client, *CUSTOMER)
    for path in ADMIN_GETS:
        assert client.get(path, headers=headers).status_code == 403, path
    order_id = bi_data["orders"][0].id
    assert client.patch(f"/api/admin/orders/{order_id}", json={"status": "SHIPPED"}, headers=headers).status_code == 403
    assert client.patch(f"/api/admin/returns/{bi_data['return'].id}", json={"status": "APPROVED"},
                        headers=headers).status_code == 403


def test_anonymous_is_unauthorized(client):
    for path in ADMIN_GETS:
        assert client.get(path).status_code == 401, path


def test_customer_denial_is_audited(client, test_db_session):
    headers = login_and_get_headers(client, *CUSTOMER)
    client.get("/api/admin/bi/overview", headers=headers)
    denied = test_db_session.query(AuditLog).filter(
        AuditLog.action == "RBAC_ACCESS_DENIED", AuditLog.entity_id == "/api/admin/bi/overview"
    ).first()
    assert denied is not None


@pytest.mark.parametrize("creds", [ADMIN, INVENTORY])
def test_staff_roles_are_allowed(client, bi_data, creds):
    headers = login_and_get_headers(client, *creds)
    for path in ADMIN_GETS:
        assert client.get(path, headers=headers).status_code == 200, path


# ---------------------------------------------------------------------------
# PG-401 — overview & revenue series
# ---------------------------------------------------------------------------

def test_overview_kpis_exclude_cancelled_orders(client, bi_data):
    headers = login_and_get_headers(client, *ADMIN)
    data = client.get("/api/admin/bi/overview?days=30", headers=headers).json()
    assert data["gmv_egp"] == 3000.0
    assert data["order_count"] == 2
    assert data["avg_order_value_egp"] == 1500.0
    assert data["unique_customers"] == 2
    assert data["pending_returns"] == 1
    platforms = {p["name"]: p["revenue_egp"] for p in data["platform_breakdown"]}
    assert platforms == {"PS5": 2000.0, "PS4": 1000.0}
    payments = {p["name"]: p["orders"] for p in data["payment_method_breakdown"]}
    assert payments == {"INSTAPAY": 1, "COD": 1}
    assert data["top_products"][0]["title"] == "DualSense Controller"


def test_revenue_series_is_zero_filled(client, bi_data):
    headers = login_and_get_headers(client, *INVENTORY)
    data = client.get("/api/admin/bi/revenue-series?days=7", headers=headers).json()
    assert len(data["points"]) == 7
    assert data["total_revenue_egp"] == 3000.0
    assert data["total_orders"] == 2
    assert sum(1 for p in data["points"] if p["revenue_egp"] == 0) == 5


# ---------------------------------------------------------------------------
# PG-402 — low stock
# ---------------------------------------------------------------------------

def test_low_stock_threshold_and_severity(client, bi_data):
    headers = login_and_get_headers(client, *INVENTORY)
    data = client.get("/api/admin/bi/low-stock", headers=headers).json()
    assert data["threshold"] == 5
    assert [i["stock_qty"] for i in data["items"]] == [0, 2, 5]
    assert [i["severity"] for i in data["items"]] == ["OUT_OF_STOCK", "CRITICAL", "LOW"]

    wider = client.get("/api/admin/bi/low-stock?threshold=6", headers=headers).json()
    assert wider["total"] == 4


# ---------------------------------------------------------------------------
# PG-403 — orders, returns, CSV
# ---------------------------------------------------------------------------

def test_orders_list_filters_by_status_and_search(client, bi_data):
    headers = login_and_get_headers(client, *ADMIN)
    all_orders = client.get("/api/admin/orders", headers=headers).json()
    assert all_orders["total"] == 3
    assert all_orders["items"][0]["order_number"] == "PG-T-0001"  # newest first

    shipped = client.get("/api/admin/orders?status=shipped", headers=headers).json()
    assert [o["order_number"] for o in shipped["items"]] == ["PG-T-0002"]

    by_email = client.get("/api/admin/orders?search=omar@", headers=headers).json()
    assert by_email["total"] == 1


def test_patch_order_status_adds_timeline_and_audit(client, bi_data, test_db_session):
    headers = login_and_get_headers(client, *INVENTORY)
    order_id = bi_data["orders"][1].id
    resp = client.patch(f"/api/admin/orders/{order_id}", json={"status": "delivered", "note": "Courier confirmed"},
                        headers=headers)
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "DELIVERED"
    assert body["timeline"][-1]["note"] == "Courier confirmed"
    assert test_db_session.query(AuditLog).filter(AuditLog.action == "ORDER_STATUS_UPDATED").count() == 1


def test_patch_order_rejects_bad_status_and_missing_order(client, bi_data):
    headers = login_and_get_headers(client, *ADMIN)
    order_id = bi_data["orders"][0].id
    assert client.patch(f"/api/admin/orders/{order_id}", json={"status": "TELEPORTED"}, headers=headers).status_code == 422
    assert client.patch("/api/admin/orders/99999", json={"status": "SHIPPED"}, headers=headers).status_code == 404


def test_return_refund_updates_order(client, bi_data, test_db_session):
    headers = login_and_get_headers(client, *ADMIN)
    rid = bi_data["return"].id
    listing = client.get("/api/admin/returns", headers=headers).json()
    assert listing["counts"]["PENDING"] == 1

    resp = client.patch(f"/api/admin/returns/{rid}", json={"status": "REFUNDED", "admin_notes": "Refunded via InstaPay"},
                        headers=headers)
    assert resp.status_code == 200
    assert resp.json()["status"] == "REFUNDED"
    assert resp.json()["order_status"] == "REFUNDED"

    overview = client.get("/api/admin/bi/overview", headers=headers).json()
    assert overview["gmv_egp"] == 2000.0  # refunded order no longer counts as revenue
    assert client.patch(f"/api/admin/returns/{rid}", json={"status": "LOST"}, headers=headers).status_code == 422


def test_orders_csv_export(client, bi_data, test_db_session):
    headers = login_and_get_headers(client, *ADMIN)
    resp = client.get("/api/admin/orders/export.csv?status=DELIVERED", headers=headers)
    assert resp.status_code == 200
    assert resp.headers["content-type"].startswith("text/csv")
    assert "playgrid_orders.csv" in resp.headers["content-disposition"]
    lines = resp.content.decode("utf-8-sig").strip().splitlines()
    assert lines[0].startswith("order_number,created_at,status")
    assert len(lines) == 2 and "PG-T-0001" in lines[1]
    assert test_db_session.query(AuditLog).filter(AuditLog.action == "ORDERS_CSV_EXPORTED").count() == 1


# ---------------------------------------------------------------------------
# PG-404 — recommendations
# ---------------------------------------------------------------------------

def test_budget_and_intent_parsing():
    assert extract_budget("PS5 football game under 2000") == 2000
    assert extract_budget("anything around 2,500 EGP") == 2500
    assert extract_budget("racing 3k") == 3000
    assert extract_budget("عايز لعبة تحت ٢٠٠٠ جنيه") == 2000
    assert extract_budget("ps5 game") is None
    intent = extract_intent("لعبة كورة اتنين على بلايستيشن 5")
    assert "football" in intent["genres"] and "co-op" in intent["genres"]
    assert intent["platform"] == "PS5"


def test_recommendations_respect_budget_platform_and_genre(client, bi_data, test_db_session):
    resp = client.post("/api/recommendations", json={"query": "football game for PS5 under 2000"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["extracted_budget_egp"] == 2000
    assert data["detected_platform"] == "PS5"
    assert [r["title"] for r in data["results"]] == ["EA Sports FC 24"]

    log = test_db_session.query(RecommendationLog).one()
    assert log.extracted_budget_egp == 2000
    assert log.user_id is None


def test_recommendations_arabic_query_logs_user(client, bi_data, test_db_session):
    headers = login_and_get_headers(client, *CUSTOMER)
    resp = client.post("/api/recommendations", json={"query": "عايز لعبة كورة تحت ٢٠٠٠ جنيه"}, headers=headers)
    data = resp.json()
    assert data["extracted_budget_egp"] == 2000
    assert "football" in data["detected_genres"]
    assert {r["title"] for r in data["results"]} == {"EA Sports FC 24", "eFootball PES 2021"}
    assert all(r["price_egp"] <= 2000 for r in data["results"])

    ahmed = test_db_session.query(User).filter(User.email == "ahmed@playgrid.eg").one()
    assert test_db_session.query(RecommendationLog).one().user_id == ahmed.id


def test_recommendations_skip_out_of_stock(client, bi_data):
    data = client.post("/api/recommendations", json={"query": "superhero open world"}).json()
    assert "Marvel's Spider-Man 2" not in [r["title"] for r in data["results"]]


def test_unknown_title_with_budget_is_not_padded(client, bi_data, test_db_session):
    """A title we don't stock stays a gap even when a budget/platform is supplied."""
    data = client.post("/api/recommendations", json={"query": "silent hill", "budget_egp": 3000, "platform": "PS5"}).json()
    assert data["results"] == []
    assert test_db_session.query(SearchGap).filter(SearchGap.query_text == "silent hill").count() == 1

    generic = client.post("/api/recommendations", json={"query": "anything under 1500"}).json()
    assert {r["title"] for r in generic["results"]} == {"EA Sports FC 24", "eFootball PES 2021"}


def test_zero_result_recommendation_feeds_search_gap(client, bi_data, test_db_session):
    for _ in range(2):
        data = client.post("/api/recommendations", json={"query": "Silent Hill f"}).json()
        assert data["results"] == []
    gap = test_db_session.query(SearchGap).filter(SearchGap.query_text == "silent hill f").one()
    assert gap.search_count == 2

    headers = login_and_get_headers(client, *ADMIN)
    logs = client.get("/api/admin/bi/recommendation-logs", headers=headers).json()
    assert logs["total"] == 2 and logs["zero_result_count"] == 2


# ---------------------------------------------------------------------------
# PG-405 — search-gap radar
# ---------------------------------------------------------------------------

def test_log_search_gap_normalizes_and_ignores_short(test_db_session):
    assert log_search_gap(test_db_session, "x") is None
    log_search_gap(test_db_session, "  GTA   VI ")
    gap = log_search_gap(test_db_session, "gta vi")
    assert gap.query_text == "gta vi"
    assert gap.search_count == 2
    assert test_db_session.query(SearchGap).count() == 1


def test_search_gap_radar_sorted_by_demand(client, test_db_session):
    for query, times in (("gta vi", 5), ("fc 26", 9), ("death stranding 2", 2)):
        for _ in range(times):
            log_search_gap(test_db_session, query)
    headers = login_and_get_headers(client, *INVENTORY)
    data = client.get("/api/admin/bi/search-gaps?limit=2", headers=headers).json()
    assert data["total_queries"] == 3
    assert data["total_searches"] == 16
    assert [g["query_text"] for g in data["items"]] == ["fc 26", "gta vi"]


def test_orders_csv_export_neutralizes_formulas(client, bi_data, test_db_session):
    ahmed = test_db_session.query(User).filter(User.email == "ahmed@playgrid.eg").one()
    ahmed.full_name = "=CMD('calc')"
    test_db_session.commit()

    headers = login_and_get_headers(client, *ADMIN)
    resp = client.get("/api/admin/orders/export.csv", headers=headers)
    assert resp.status_code == 200
    assert "'=CMD('calc')" in resp.content.decode("utf-8-sig")
