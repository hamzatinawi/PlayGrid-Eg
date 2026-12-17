"""Automated QA suite for PlayGrid EG v2.1 Graduation Project upgrades (Phases 1-3)."""

from app.models.commerce import Product
from tests.conftest import login_and_get_headers


def _seed_sample_catalog(db):
    items = [
        Product(
            title="PlayStation 5 Slim Console (Disc Edition 1TB)",
            slug="ps5-slim-disc-1tb",
            category="Consoles",
            platform="PS5",
            genres_tags="Console Hardware Gaming",
            description="Next-gen PS5 Slim 1TB disc edition.",
            price_egp=27500.0,
            stock_qty=5,
            pegi_rating="N/A",
            image_url="/images/products/item_23.jpg",
            is_featured=True,
        ),
        Product(
            title="DualSense Wireless Controller - Midnight Black",
            slug="dualsense-midnight-black",
            category="Accessories",
            platform="PS5",
            genres_tags="Controller Accessory Hardware Multiplayer",
            description="Official PS5 wireless controller.",
            price_egp=3650.0,
            stock_qty=12,
            pegi_rating="N/A",
            image_url="/images/products/item_21.jpg",
            is_featured=True,
        ),
        Product(
            title="EA Sports FC 25",
            slug="ea-sports-fc-25-ps5",
            category="Games",
            platform="PS5",
            genres_tags="Sports Football Multiplayer Co-op",
            description="Football simulation with 5v5 Rush mode.",
            price_egp=2650.0,
            stock_qty=15,
            pegi_rating="3+",
            image_url="/images/products/item_1.jpg",
            is_featured=True,
        ),
        Product(
            title="It Takes Two",
            slug="it-takes-two-ps5",
            category="Games",
            platform="PS5",
            genres_tags="Co-op Adventure Platformer Family",
            description="Split-screen co-op adventure.",
            price_egp=1350.0,
            stock_qty=10,
            pegi_rating="12+",
            image_url="/images/products/item_11.jpg",
            is_featured=False,
        ),
    ]
    db.add_all(items)
    db.commit()
    for p in items:
        db.refresh(p)
    return items


def test_v21_demo_quick_login_customer_and_admin(client):
    """1-Click Demo Quick-Login works reliably for both player@playgrid.eg and admin@playgrid.eg."""
    cust = client.post("/api/auth/demo-login", json={"persona": "customer"})
    assert cust.status_code == 200
    assert cust.json()["user"]["email"] == "player@playgrid.eg"
    assert cust.json()["user"]["role"] == "customer"
    assert cust.json()["access_token"]

    # Standard email/password login for player@playgrid.eg also works with zero 401/bcrypt errors
    direct = client.post("/api/auth/login", json={"email": "player@playgrid.eg", "password": "Player@123"})
    assert direct.status_code == 200

    adm = client.post("/api/auth/demo-login", json={"persona": "admin"})
    assert adm.status_code == 200
    assert adm.json()["user"]["email"] == "admin@playgrid.eg"
    assert adm.json()["user"]["role"] == "super_admin"


def test_v21_hardware_lab_advanced_cert_auto_vault_and_boosted_tradein(client):
    """Hardware Lab stores circularity/latency metrics, auto-registers Vault passport, and claims boosted trade-in."""
    cust_token = client.post("/api/auth/demo-login", json={"persona": "customer"}).json()["access_token"]
    headers = {"Authorization": f"Bearer {cust_token}"}

    cert_resp = client.post(
        "/api/gamepad/certificates",
        json={
            "controller_name": "DualSense Wireless Controller",
            "connection_type": "Web Gamepad API",
            "left_drift_pct": 1.3,
            "right_drift_pct": 1.7,
            "l2_max_pressure": 100.0,
            "r2_max_pressure": 100.0,
            "buttons_tested_count": 16,
            "total_buttons_count": 16,
            "polling_rate_hz": 250.0,
            "left_circularity_error_pct": 6.8,
            "right_circularity_error_pct": 7.2,
            "l2_linearity_pct": 98.5,
            "r2_linearity_pct": 97.8,
            "avg_input_latency_ms": 4.1,
            "haptics_passed": True,
            "auto_register_vault": True,
        },
        headers=headers,
    )
    assert cert_resp.status_code == 201, cert_resp.text
    cert = cert_resp.json()
    assert cert["health_grade"] == "A"
    assert cert["linked_serial_number"].startswith("PGV-PAD-")
    assert cert["advanced_metrics"]["left_circularity_error_pct"] == 6.8
    assert cert["boosted_trade_in"]["eligible"] is True
    assert cert["boosted_trade_in"]["boosted_value_egp"] > cert["boosted_trade_in"]["standard_value_egp"]

    # Device is now in the customer's Serial Vault with REGISTERED + GAMEPAD_LINKED hash-chained blocks
    vault_devices = client.get("/api/vault/my-devices", headers=headers).json()
    matching = [d for d in vault_devices if d["serial_number"] == cert["linked_serial_number"]]
    assert len(matching) == 1
    assert len(matching[0]["events"]) == 2

    # 1-Click claim Boosted Trade-In Quote
    claim = client.post(f"/api/gamepad/certificates/{cert['cert_code']}/claim-trade-in", headers=headers)
    assert claim.status_code == 201
    quote = claim.json()
    assert quote["trade_in_value_egp"] == cert["boosted_trade_in"]["boosted_value_egp"]


def test_v21_copilot_setup_builder_bulk_cart_tradein_checkout_and_tracking(client, test_db_session):
    """End-to-end flow: Copilot Setup -> Bulk Add to Cart -> Trade-In Credit Checkout -> 4-Stage Tracking & Admin Queue."""
    products = _seed_sample_catalog(test_db_session)
    cust_headers = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")
    admin_headers = login_and_get_headers(client, "admin@playgrid.eg", "Admin@123")

    # 1. Copilot Setup Builder within 9,000 EGP (already owns PS5)
    copilot = client.post(
        "/api/copilot/build-setup",
        json={
            "budget_egp": 9000,
            "play_style": "competitive_sports",
            "owned_gear": ["ps5"],
            "players": 2,
            "platform": "PS5",
            "query": "football couch multiplayer",
        },
        headers=cust_headers,
    )
    assert copilot.status_code == 200
    setup = copilot.json()
    assert setup["within_budget"] is True
    assert len(setup["cart_payload"]) >= 2
    assert setup["squad_bundle"]["eligible"] is True

    # 2. One-tap bulk add recommended bundle to cart
    cart_resp = client.post("/api/cart/bulk", json={"items": setup["cart_payload"]}, headers=cust_headers)
    assert cart_resp.status_code == 201
    assert cart_resp.json()["total_items"] == len(setup["cart_payload"])

    # 3. Get instant trade-in quote and apply at checkout
    quote = client.post(
        "/api/trade-in/estimate",
        json={
            "device_category": "CONTROLLER",
            "device_model": "DualShock 4 Wireless Controller (PS4)",
            "condition_grade": "GOOD",
        },
        headers=cust_headers,
    ).json()
    assert quote["trade_in_value_egp"] > 0

    order_resp = client.post(
        "/api/orders",
        json={
            "payment_method": "COD",
            "trade_in_quote_code": quote["quote_code"],
        },
        headers=cust_headers,
    )
    assert order_resp.status_code == 201, order_resp.text
    order = order_resp.json()
    assert order["trade_in_quote_code"] == quote["quote_code"]
    assert order["trade_in_credit_egp"] == quote["trade_in_value_egp"]
    assert order["total_egp"] == round(order["subtotal_egp"] - quote["trade_in_value_egp"], 2)
    assert [s["label"] for s in order["tracking"]] == [
        "Confirmed",
        "Diagnostic Verified",
        "Out for Delivery",
        "Delivered",
    ]
    assert order["tracking"][0]["reached"] is True
    assert order["tracking"][1]["reached"] is False

    # 4. Admin updates order through Diagnostic Verified -> Out for Delivery -> Delivered
    client.patch(
        f"/api/admin/orders/{order['id']}",
        json={"status": "DIAGNOSTIC_VERIFIED", "note": "QA bench passed"},
        headers=admin_headers,
    )
    mid_timeline = client.get(f"/api/orders/{order['id']}/timeline", headers=cust_headers).json()
    assert mid_timeline["tracking"][1]["current"] is True

    # 5. Admin Trade-In Approval Queue shows PENDING_INSPECTION and approves it
    queue = client.get("/api/admin/trade-ins?status=PENDING_INSPECTION", headers=admin_headers).json()
    assert queue["total"] == 1
    approved = client.patch(
        f"/api/admin/trade-ins/{quote['id']}",
        json={"status": "APPROVED", "admin_notes": "Controller inspected and accepted."},
        headers=admin_headers,
    )
    assert approved.status_code == 200
    assert approved.json()["status"] == "APPROVED"

    # 6. Wishlist Price-Drop Alert fires when Admin lowers product price
    target_game = products[2]
    client.post(f"/api/wishlist/{target_game.id}", headers=cust_headers)
    assert client.get("/api/wishlist/alerts", headers=cust_headers).json() == []

    upd = client.patch(
        f"/api/admin/products/{target_game.id}",
        json={"price_egp": 2199.0, "stock_qty": 20},
        headers=admin_headers,
    )
    assert upd.status_code == 200
    alerts = client.get("/api/wishlist/alerts", headers=cust_headers).json()
    assert len(alerts) == 1
    assert alerts[0]["has_price_drop"] is True
    assert alerts[0]["price_drop_egp"] == 451.0


def test_v21_single_origin_spa_and_api_404(client):
    """Single-origin fallback serves built SPA index.html for client routes and 404 JSON for unknown /api routes."""
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "healthy"

    missing_api = client.get("/api/does-not-exist")
    assert missing_api.status_code == 404

    spa_route = client.get("/gamepad-lab")
    assert spa_route.status_code == 200
