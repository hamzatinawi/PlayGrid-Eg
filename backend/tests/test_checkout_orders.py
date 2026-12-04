from datetime import datetime, timedelta, timezone

from app.models.commerce import CartItem, Coupon, Order, Product
from app.models.user import AuditLog
from tests.conftest import login_and_get_headers


def _seed_products_and_coupons(db):
    p1 = Product(
        title="EA Sports FC 25",
        slug="ea-sports-fc-25-ps5",
        category="Games",
        platform="PS5",
        genres_tags="Sports Football",
        description="Football simulation",
        price_egp=2650.0,
        stock_qty=5,
        pegi_rating="3+",
        image_url="/images/products/item_1.jpg",
        is_featured=True,
    )
    p2 = Product(
        title="eFootball PES 2021 Season Update",
        slug="efootball-pes-2021-ps4",
        category="Games",
        platform="PS4",
        genres_tags="Sports Football",
        description="Classic tactical football",
        price_egp=950.0,
        stock_qty=3,
        pegi_rating="3+",
        image_url="/images/products/item_3.jpg",
        is_featured=False,
    )
    p_oos = Product(
        title="PS5 Collector Edition",
        slug="ps5-collector-edition",
        category="Consoles",
        platform="PS5",
        genres_tags="Hardware",
        description="Limited run",
        price_egp=30000.0,
        stock_qty=0,
        pegi_rating="N/A",
        image_url="",
        is_featured=False,
    )
    c_play10 = Coupon(
        code="PLAY10",
        discount_type="PERCENT",
        discount_value=10.0,
        min_order_egp=1000.0,
        max_uses=500,
    )
    c_cairo = Coupon(
        code="CAIRO250",
        discount_type="FIXED_EGP",
        discount_value=250.0,
        min_order_egp=2000.0,
        max_uses=200,
    )
    c_expired = Coupon(
        code="OLD50",
        discount_type="FIXED_EGP",
        discount_value=50.0,
        min_order_egp=0.0,
        max_uses=10,
        expires_at=datetime.now(timezone.utc) - timedelta(days=1),
    )
    c_inactive = Coupon(
        code="OFF20",
        discount_type="PERCENT",
        discount_value=20.0,
        min_order_egp=0.0,
        max_uses=10,
        is_active=False,
    )
    db.add_all([p1, p2, p_oos, c_play10, c_cairo, c_expired, c_inactive])
    db.commit()
    db.refresh(p1)
    db.refresh(p2)
    db.refresh(p_oos)
    return p1, p2, p_oos


def test_cart_crud_and_stock_validation(client, test_db_session):
    p1, p2, p_oos = _seed_products_and_coupons(test_db_session)
    assert client.get("/api/cart").status_code == 401

    headers = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")

    # Out of stock product blocked
    oos_resp = client.post("/api/cart", json={"product_id": p_oos.id, "quantity": 1}, headers=headers)
    assert oos_resp.status_code == 400

    # Add 2 units of p1 (stock=5)
    add1 = client.post("/api/cart", json={"product_id": p1.id, "quantity": 2}, headers=headers)
    assert add1.status_code == 201
    assert add1.json()["total_items"] == 2
    assert add1.json()["subtotal_egp"] == 5300.0

    # Increment via /api/cart/items alias by 3 -> reaches max stock 5
    add2 = client.post("/api/cart/items", json={"product_id": p1.id, "quantity": 3}, headers=headers)
    assert add2.status_code == 201
    assert add2.json()["total_items"] == 5

    # Exceeding stock (5 + 1 > 5) fails with 400
    over = client.post("/api/cart", json={"product_id": p1.id, "quantity": 1}, headers=headers)
    assert over.status_code == 400

    item_id = add2.json()["items"][0]["id"]

    # PATCH exceeding stock fails
    patch_over = client.patch(f"/api/cart/{item_id}", json={"quantity": 6}, headers=headers)
    assert patch_over.status_code == 400

    # PATCH valid quantity
    patch_ok = client.patch(f"/api/cart/{item_id}", json={"quantity": 1}, headers=headers)
    assert patch_ok.status_code == 200
    assert patch_ok.json()["total_items"] == 1
    assert patch_ok.json()["subtotal_egp"] == 2650.0

    # Add p2 and then delete p1
    add_p2 = client.post("/api/cart", json={"product_id": p2.id, "quantity": 1}, headers=headers)
    assert add_p2.json()["total_items"] == 2

    deleted = client.delete(f"/api/cart/{item_id}", headers=headers)
    assert deleted.status_code == 200
    assert deleted.json()["total_items"] == 1
    assert deleted.json()["items"][0]["product_id"] == p2.id


def test_coupon_validation_play10_and_cairo250(client, test_db_session):
    _seed_products_and_coupons(test_db_session)
    headers = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")

    # PLAY10 valid on 2650 EGP -> 265 EGP off
    r1 = client.post("/api/coupons/validate", json={"code": "play10", "subtotal_egp": 2650.0}, headers=headers)
    assert r1.status_code == 200
    d1 = r1.json()
    assert d1["valid"] is True
    assert d1["code"] == "PLAY10"
    assert d1["discount_egp"] == 265.0
    assert d1["final_total_egp"] == 2385.0

    # CAIRO250 valid on 2650 EGP -> 250 EGP off
    r2 = client.post("/api/coupons/validate", json={"code": "CAIRO250", "subtotal_egp": 2650.0}, headers=headers)
    assert r2.status_code == 200
    d2 = r2.json()
    assert d2["discount_egp"] == 250.0
    assert d2["final_total_egp"] == 2400.0

    # Minimum order enforcement
    r_min = client.post("/api/coupons/validate", json={"code": "CAIRO250", "subtotal_egp": 1500.0}, headers=headers)
    assert r_min.status_code == 400

    # Expired & inactive & missing coupons rejected
    assert client.post("/api/coupons/validate", json={"code": "OLD50", "subtotal_egp": 1500.0}, headers=headers).status_code == 400
    assert client.post("/api/coupons/validate", json={"code": "OFF20", "subtotal_egp": 1500.0}, headers=headers).status_code == 400
    assert client.post("/api/coupons/validate", json={"code": "NOPE", "subtotal_egp": 1500.0}, headers=headers).status_code == 404


def test_order_checkout_timeline_and_pdf_invoice(client, test_db_session):
    p1, p2, _ = _seed_products_and_coupons(test_db_session)
    ahmed_headers = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")
    omar_headers = login_and_get_headers(client, "omar@playgrid.eg", "Gamer@123")

    # Empty cart checkout fails
    empty_order = client.post("/api/orders", json={"payment_method": "COD"}, headers=ahmed_headers)
    assert empty_order.status_code == 400

    # Add 1x p1 (2650) + 1x p2 (950) = 3600 EGP
    client.post("/api/cart", json={"product_id": p1.id, "quantity": 1}, headers=ahmed_headers)
    client.post("/api/cart", json={"product_id": p2.id, "quantity": 1}, headers=ahmed_headers)

    # InstaPay without reference rejected
    bad_instapay = client.post(
        "/api/orders",
        json={"payment_method": "INSTAPAY", "payment_reference": ""},
        headers=ahmed_headers,
    )
    assert bad_instapay.status_code == 400

    # Place COD order with PLAY10 (10% of 3600 = 360 -> 3240 EGP)
    order1_resp = client.post(
        "/api/orders",
        json={
            "payment_method": "COD",
            "coupon_code": "PLAY10",
            "city": "Cairo",
            "shipping_address": "New Cairo, Fifth Settlement",
            "phone": "+201011223344",
        },
        headers=ahmed_headers,
    )
    assert order1_resp.status_code == 201, order1_resp.text
    order1 = order1_resp.json()
    assert order1["subtotal_egp"] == 3600.0
    assert order1["discount_egp"] == 360.0
    assert order1["total_egp"] == 3240.0
    assert order1["status"] == "PLACED"
    assert order1["coupon_code"] == "PLAY10"
    assert len(order1["items"]) == 2
    assert len(order1["timeline"]) == 1
    assert order1["timeline"][0]["status"] == "PLACED"

    # Cart cleared & stock deducted & coupon incremented & audit logged
    assert client.get("/api/cart", headers=ahmed_headers).json()["total_items"] == 0
    test_db_session.refresh(p1)
    test_db_session.refresh(p2)
    assert p1.stock_qty == 4
    assert p2.stock_qty == 2
    audit_entry = (
        test_db_session.query(AuditLog)
        .filter(AuditLog.action == "ORDER_PLACED", AuditLog.entity_id == order1["order_number"])
        .first()
    )
    assert audit_entry is not None

    # Place second order via VODAFONE_CASH with CAIRO250
    client.post("/api/cart", json={"product_id": p1.id, "quantity": 1}, headers=ahmed_headers)
    order2_resp = client.post(
        "/api/orders",
        json={
            "payment_method": "VODAFONE_CASH",
            "payment_reference": "01011223344-VFC991",
            "coupon_code": "CAIRO250",
        },
        headers=ahmed_headers,
    )
    assert order2_resp.status_code == 201
    order2 = order2_resp.json()
    assert order2["payment_method"] == "VODAFONE_CASH"
    assert order2["payment_reference"] == "01011223344-VFC991"
    assert order2["discount_egp"] == 250.0
    assert order2["total_egp"] == 2400.0

    # GET /api/orders/my sorted newest first
    my_orders = client.get("/api/orders/my", headers=ahmed_headers)
    assert my_orders.status_code == 200
    orders_list = my_orders.json()
    assert len(orders_list) == 2
    assert orders_list[0]["id"] == order2["id"]
    assert orders_list[1]["id"] == order1["id"]

    # Timeline & PDF Invoice authorization + content verification
    assert client.get(f"/api/orders/{order1['id']}/timeline", headers=omar_headers).status_code == 403
    assert client.get(f"/api/orders/{order1['id']}/invoice.pdf", headers=omar_headers).status_code == 403

    tl_resp = client.get(f"/api/orders/{order1['id']}/timeline", headers=ahmed_headers)
    assert tl_resp.status_code == 200
    assert tl_resp.json()["order_number"] == order1["order_number"]

    pdf_resp = client.get(f"/api/orders/{order1['id']}/invoice.pdf", headers=ahmed_headers)
    assert pdf_resp.status_code == 200
    assert "application/pdf" in pdf_resp.headers["content-type"]
    assert order1["order_number"] in pdf_resp.headers["content-disposition"]
    assert pdf_resp.content.startswith(b"%PDF-")
    assert len(pdf_resp.content) > 1000
