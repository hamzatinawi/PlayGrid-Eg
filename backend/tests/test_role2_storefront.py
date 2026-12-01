import pytest
from fastapi.testclient import TestClient

from app.database import get_db
from app.main import app
from app.models.commerce import Order, OrderItem, Product, SearchGap
from app.models.user import User
from app.services.role2_seed import seed_role2_storefront
from seed import seed_gamepad_certificates, seed_products_and_coupons, seed_vault_devices
from tests.conftest import login_and_get_headers


@pytest.fixture()
def role2_client(test_db_session):
    """TestClient pre-seeded with Role 1 baseline + Role 2 storefront/squad/trust records."""
    users_list = test_db_session.query(User).all()
    users_map = {u.email: u for u in users_list}
    if "youssef@playgrid.eg" not in users_map:
        from app.core.security import hash_password

        youssef = User(
            full_name="Youssef Nabil",
            email="youssef@playgrid.eg",
            password_hash=hash_password("Gamer@123"),
            role="customer",
            city="Alexandria",
        )
        test_db_session.add(youssef)
        test_db_session.commit()
        test_db_session.refresh(youssef)
        users_map[youssef.email] = youssef

    seed_products_and_coupons(test_db_session)
    seed_vault_devices(test_db_session, users_map)
    seed_gamepad_certificates(test_db_session, users_map)
    seed_role2_storefront(test_db_session)

    def _override_get_db():
        try:
            yield test_db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def test_r2_01_bilingual_arabic_and_english_search_and_facets(role2_client):
    """R2-01: Storefront supports Arabic and English multi-keyword search plus catalog facets."""
    fifa_ar = role2_client.get("/api/products", params={"search": "فيفا ps5"})
    assert fifa_ar.status_code == 200
    titles = [p["title"] for p in fifa_ar.json()]
    assert any("FC 25" in t for t in titles)

    pad_ar = role2_client.get("/api/products", params={"search": "دراع مفحوص"})
    assert pad_ar.status_code == 200
    assert any("DualSense" in p["title"] for p in pad_ar.json())

    facets = role2_client.get("/api/products/facets")
    assert facets.status_code == 200
    f_data = facets.json()
    assert "PS5" in f_data["platforms"]
    assert "VERIFIED_PRE_OWNED" in f_data["conditions"]
    assert f_data["max_price_egp"] >= 27500.0


def test_r2_02_condition_pegi_price_sorting_and_search_gap_logging(role2_client, test_db_session):
    """R2-02: Filters narrow catalog accurately and zero-result queries log to search_gaps."""
    preowned = role2_client.get("/api/products", params={"condition": "VERIFIED_PRE_OWNED"})
    assert preowned.status_code == 200
    assert len(preowned.json()) == 4
    assert all(p["condition"] == "VERIFIED_PRE_OWNED" for p in preowned.json())

    budget = role2_client.get(
        "/api/products",
        params={"platform": "PS5", "pegi": "3+", "max_price": 2500, "sort": "price_asc"},
    )
    assert budget.status_code == 200
    prices = [p["price_egp"] for p in budget.json()]
    assert prices == sorted(prices)
    assert all(p <= 2500 for p in prices)

    miss = role2_client.get("/api/products", params={"search": "Nintendo Switch OLED Zelda"})
    assert miss.status_code == 200
    assert miss.json() == []
    gap = test_db_session.query(SearchGap).filter(SearchGap.query_text == "nintendo switch oled zelda").first()
    assert gap is not None and gap.search_count == 1


def test_r2_03_live_vault_and_gamepad_trust_badges_on_preowned(role2_client):
    """R2-03: Pre-owned hardware listings expose real Serial Vault CLEAN & Gamepad Lab 0% Drift badges."""
    items = role2_client.get("/api/products", params={"condition": "VERIFIED_PRE_OWNED"}).json()
    zero_pad = next(p for p in items if p["slug"] == "dualsense-cosmic-red-zero-drift-pre-owned")
    assert zero_pad["vault_badge"]["serial_number"] == "DS5-EG-2025-00010"
    assert zero_pad["vault_badge"]["status"] == "CLEAN"
    assert zero_pad["vault_badge"]["chain_verified"] is True
    assert zero_pad["gamepad_badge"]["cert_code"] == "PG-CERT-ZERO01"
    assert zero_pad["gamepad_badge"]["max_drift_pct"] == 0.0
    assert zero_pad["gamepad_badge"]["health_grade"] == "A"

    # Cross-verify directly against Member 4's public endpoints
    v_resp = role2_client.get(f"/api/vault/public/check/{zero_pad['linked_serial_number']}")
    assert v_resp.status_code == 200 and v_resp.json()["status"] == "CLEAN"
    g_resp = role2_client.get(f"/api/gamepad/certificates/{zero_pad['linked_cert_code']}")
    assert g_resp.status_code == 200 and g_resp.json()["left_drift_pct"] == 0.0


def test_r2_04_compare_wishlist_and_verified_reviews(role2_client, test_db_session):
    """R2-04: Side-by-side compare, authenticated wishlist CRUD, and verified_purchase reviews."""
    products = role2_client.get("/api/products").json()
    p1, p2 = products[0], products[1]

    cmp_ok = role2_client.get("/api/products/compare", params={"left_id": p1["id"], "right_id": p2["id"]})
    assert cmp_ok.status_code == 200
    assert len(cmp_ok.json()["rows"]) >= 8

    cmp_same = role2_client.get("/api/products/compare", params={"left_id": p1["id"], "right_id": p1["id"]})
    assert cmp_same.status_code == 400

    # Unauthenticated wishlist rejected
    assert role2_client.get("/api/wishlist").status_code == 401

    ahmed_headers = login_and_get_headers(role2_client, "ahmed@playgrid.eg", "Gamer@123")
    add_w = role2_client.post(f"/api/wishlist/{p1['id']}", headers=ahmed_headers)
    assert add_w.status_code == 201 and add_w.json()["in_wishlist"] is True
    list_w = role2_client.get("/api/wishlist", headers=ahmed_headers)
    assert any(w["product_id"] == p1["id"] for w in list_w.json())
    del_w = role2_client.delete(f"/api/wishlist/{p1['id']}", headers=ahmed_headers)
    assert del_w.status_code == 200 and del_w.json()["in_wishlist"] is False

    # Review without order -> verified_purchase == False
    rev1 = role2_client.post(
        f"/api/products/{p2['id']}/reviews",
        json={"rating": 4, "title": "Great pickup", "comment": "Smooth framerate and quick shipping."},
        headers=ahmed_headers,
    )
    assert rev1.status_code == 201
    assert rev1.json()["verified_purchase"] is False

    # Create completed order for Omar on p2 -> verified_purchase == True
    omar = test_db_session.query(User).filter(User.email == "omar@playgrid.eg").first()
    order = Order(
        order_number="PG-ORD-TEST01",
        user_id=omar.id,
        subtotal_egp=p2["price_egp"],
        discount_egp=0.0,
        total_egp=p2["price_egp"],
        payment_method="COD",
        status="DELIVERED",
    )
    test_db_session.add(order)
    test_db_session.commit()
    test_db_session.refresh(order)
    test_db_session.add(OrderItem(order_id=order.id, product_id=p2["id"], quantity=1, unit_price_egp=p2["price_egp"]))
    test_db_session.commit()

    omar_headers = login_and_get_headers(role2_client, "omar@playgrid.eg", "Gamer@123")
    rev2 = role2_client.post(
        f"/api/products/{p2['id']}/reviews",
        json={"rating": 5, "title": "Verified buyer review", "comment": "100% original seal from PlayGrid EG."},
        headers=omar_headers,
    )
    assert rev2.status_code == 201
    assert rev2.json()["verified_purchase"] is True


def test_r2_05_3d_showcase_hotspots_and_presets(role2_client):
    """R2-05: 3D Showcase returns category-aware presets, camera angles, and product-specific hotspots."""
    items = role2_client.get("/api/products").json()
    zero_pad = next(p for p in items if p["slug"] == "dualsense-cosmic-red-zero-drift-pre-owned")
    ps5_slim = next(p for p in items if p["slug"] == "ps5-slim-1tb-verified-pre-owned")
    fc25 = next(p for p in items if "FC 25" in p["title"])

    # Controller hotspots
    pad_3d = role2_client.get(f"/api/products/{zero_pad['id']}/3d-showcase")
    assert pad_3d.status_code == 200
    d = pad_3d.json()
    assert d["model_preset"] == "dualsense"
    assert len(d["camera_presets"]) == 4
    assert {h["title"] for h in d["hotspots"]} == {
        "Hall-Effect / Analog Stick Drift Telemetry",
        "Adaptive Triggers (L2/R2) Resistance",
        "Battery Cycle & USB-C Port",
        "Shell & Grip Condition",
    }
    stick_hs = next(h for h in d["hotspots"] if h["id"] == "hall-effect-sticks")
    assert "0.0%" in stick_hs["telemetry_value"]

    # Console hotspots (no controller drift telemetry on consoles)
    ps5_3d = role2_client.get(f"/api/products/{ps5_slim['id']}/3d-showcase")
    assert ps5_3d.status_code == 200
    ps5_data = ps5_3d.json()
    assert ps5_data["model_preset"] == "ps5_console"
    assert ps5_data["rear_image_url"] == "/images/products/item_23_rear.jpg"
    assert len(ps5_data["inspection_angles"]) == 2
    assert "RENT" in ps5_data["listing_modes"]
    assert {h["title"] for h in ps5_data["hotspots"]} == {
        "Thermal Cooling & Fan Acoustics",
        "Rear I/O Ports (HDMI 2.1 / LAN / Power)",
        "SSD Expansion & Storage Health",
        "Outer Chassis & Seal Grade",
    }

    # Game disc hotspots (no hardware triggers/thermals on game discs)
    game_3d = role2_client.get(f"/api/products/{fc25['id']}/3d-showcase")
    assert game_3d.status_code == 200
    game_data = game_3d.json()
    assert game_data["model_preset"] == "game_case"
    assert {h["title"] for h in game_data["hotspots"]} == {
        "Disc Surface & Blu-ray Integrity",
        "Region & Language Compatibility",
        "Digital Patch / DLC Readiness",
        "Box & Cover Condition",
    }


def test_r2_06_squad_bundle_tiered_discounts_and_slot_claiming(role2_client):
    """R2-06: Squad bundles compute 8%/12%/15% discounts, per-player EGP share, and slot claims."""
    items = role2_client.get("/api/products").json()
    fc25 = next(p for p in items if "FC 25" in p["title"])
    pad = next(p for p in items if "DualSense Wireless Controller - Midnight Black" in p["title"])

    req_items = [{"product_id": fc25["id"], "quantity": 1}, {"product_id": pad["id"], "quantity": 1}]
    expected_subtotal = fc25["price_egp"] + pad["price_egp"]

    for size, expected_pct in [(2, 8.0), (3, 12.0), (4, 15.0)]:
        prev = role2_client.post("/api/squad-bundles/preview", json={"squad_size": size, "items": req_items})
        assert prev.status_code == 200
        body = prev.json()
        assert body["discount_pct"] == expected_pct
        expected_total = round(expected_subtotal * (1 - expected_pct / 100.0), 2)
        assert body["total_egp"] == expected_total
        assert body["per_player_egp"] == round(expected_total / size, 2)

    # Create persistent 2-player bundle and claim slot 2
    created = role2_client.post(
        "/api/squad-bundles",
        json={"title": "Maadi Duo Night", "host_name": "Muhammed", "squad_size": 2, "items": req_items},
    )
    assert created.status_code == 201
    bundle = created.json()
    assert bundle["share_code"].startswith("PG-SQD-")
    assert bundle["status"] == "OPEN"
    assert bundle["claimed_slots_count"] == 1

    fetched = role2_client.get(f"/api/squad-bundles/{bundle['share_code']}")
    assert fetched.status_code == 200

    claim = role2_client.post(
        f"/api/squad-bundles/{bundle['share_code']}/slots/2/claim",
        json={"claimer_name": "Karim"},
    )
    assert claim.status_code == 200
    assert claim.json()["status"] == "READY"
    assert claim.json()["claimed_slots_count"] == 2

    dup_claim = role2_client.post(
        f"/api/squad-bundles/{bundle['share_code']}/slots/2/claim",
        json={"claimer_name": "Late Friend"},
    )
    assert dup_claim.status_code == 409


def test_r2_07_trade_in_calculation_gamepad_cert_bonus_and_stolen_block(role2_client):
    """R2-07: Trade-in applies condition + Gamepad Lab cert multipliers and blocks stolen hardware."""
    ps5_new = role2_client.get("/api/products", params={"search": "PlayStation 5 Slim Console"}).json()[0]

    # With Grade A Gamepad Lab certificate PG-CERT-DEMO01 (+15% bonus)
    # DualSense Edge Wireless Pro base = 4400 * 1.0 (MINT) * 1.15 (Grade A) = 5060.0 EGP
    quote = role2_client.post(
        "/api/trade-in/estimate",
        json={
            "device_category": "CONTROLLER",
            "device_model": "DualSense Edge Wireless Pro",
            "condition_grade": "MINT",
            "cert_code": "PG-CERT-DEMO01",
            "target_product_id": ps5_new["id"],
        },
    )
    assert quote.status_code == 201
    q = quote.json()
    assert q["cert_bonus_multiplier"] == 1.15
    assert q["trade_in_value_egp"] == 5060.0
    assert q["net_payable_egp"] == round(ps5_new["price_egp"] - 5060.0, 2)
    assert q["cert_metrics"]["health_grade"] == "A"

    # Issue a FAIL certificate (>10% drift) -> 0.70x deduction
    ahmed_headers = login_and_get_headers(role2_client, "ahmed@playgrid.eg", "Gamer@123")
    fail_cert = role2_client.post(
        "/api/gamepad/certificates",
        json={
            "controller_name": "Drifting DualSense",
            "left_drift_pct": 15.0,
            "right_drift_pct": 2.0,
            "l2_max_pressure": 100.0,
            "r2_max_pressure": 100.0,
            "buttons_tested_count": 16,
            "total_buttons_count": 16,
        },
        headers=ahmed_headers,
    ).json()
    fail_quote = role2_client.post(
        "/api/trade-in/estimate",
        json={
            "device_category": "CONTROLLER",
            "device_model": "DualSense Wireless Controller (PS5)",
            "condition_grade": "GOOD",
            "cert_code": fail_cert["cert_code"],
        },
    )
    assert fail_quote.status_code == 201
    # 2150 * 0.85 * 0.70 = 1279.25
    assert fail_quote.json()["trade_in_value_egp"] == 1279.25

    # Stolen hardware certificate blocked
    role2_client.post(
        "/api/vault/DS5-EG-2025-77301/report-stolen",
        json={"incident_notes": "Lost in transit"},
        headers=ahmed_headers,
    )
    blocked = role2_client.post(
        "/api/trade-in/estimate",
        json={
            "device_category": "CONTROLLER",
            "device_model": "DualSense Edge Wireless Pro",
            "condition_grade": "MINT",
            "cert_code": "PG-CERT-DEMO01",
        },
    )
    assert blocked.status_code == 400
    assert "STOLEN" in blocked.json()["detail"]


def test_r2_08_idempotent_seeding_preserves_member4_data(role2_client, test_db_session):
    """R2-08: Re-running Role 2 seed is idempotent and never wipes Member 4 vault/cert records."""
    before_products = test_db_session.query(Product).count()
    seed_role2_storefront(test_db_session)
    after_products = test_db_session.query(Product).count()
    assert before_products == after_products == 28

    stolen_ps5 = role2_client.get("/api/vault/public/check/PS5-EG-2024-99104")
    assert stolen_ps5.status_code == 200 and stolen_ps5.json()["status"] == "FLAGGED_STOLEN"


def test_r2_09_all_products_have_authentic_local_images(role2_client):
    """R2-09: All seeded catalog & pre-owned products expose valid local product images (no empty image_url)."""
    items = role2_client.get("/api/products").json()
    assert len(items) == 28
    assert all(p["image_url"].startswith("/images/products/item_") for p in items)
    ps4_pro = next(p for p in items if p["slug"] == "ps4-pro-1tb-verified-pre-owned")
    assert ps4_pro["image_url"] == "/images/products/item_27.jpg"
    assert ps4_pro["image_url"] != "/images/products/item_23.jpg"
