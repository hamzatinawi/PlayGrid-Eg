import re
from sqlalchemy.orm import Session

from app.core.audit import log_audit_event
from app.core.security import hash_password
from app.database import SessionLocal, init_db
from app.models.commerce import Coupon, Order, OrderItem, OrderStatusEvent, Product, Wishlist
from app.models.gamepad import GamepadCertificate
from app.models.storefront import ProductTrustProfile
from app.models.trade_in import TradeInQuote
from app.models.user import AuditLog, User
from app.models.vault import ConsoleVaultDevice
from app.services.gamepad_service import issue_gamepad_certificate
from app.services.hash_chain import append_vault_event


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


LEGACY_CATALOG = [
    ("Games", "EA Sports FC 25", "PS5", "Sports Football Multiplayer Co-op", 2650.0, 18, "3+", "/images/products/item_1.jpg", True, "Realistic football simulation with 5v5 Rush mode, FC IQ tactics, Ultimate Team, and local couch co-op multiplayer."),
    ("Games", "EA Sports FC 24", "PS5", "Sports Football Multiplayer Co-op", 1450.0, 12, "3+", "/images/products/item_2.jpg", False, "Competitive football sports game featuring HyperMotionV, Ultimate Team squad building, and local two-player matches."),
    ("Games", "eFootball PES 2021 Season Update", "PS4", "Sports Football Multiplayer Co-op", 950.0, 7, "3+", "/images/products/item_3.jpg", False, "Classic tactical football simulation with Master League, myClub, and smooth local couch multiplayer on PS4 and PS5."),
    ("Games", "NBA 2K25", "PS5", "Sports Basketball Multiplayer Co-op", 2400.0, 9, "3+", "/images/products/item_4.jpg", False, "Pro basketball sports simulation with MyCAREER, MyTEAM, and competitive local multiplayer."),
    ("Games", "Marvel's Spider-Man 2", "PS5", "Action Adventure Open-World Single-Player Superhero", 2850.0, 14, "16+", "/images/products/item_5.jpg", True, "Open-world superhero action adventure in New York playing as Peter Parker and Miles Morales with fast web-swinging combat."),
    ("Games", "Marvel's Spider-Man: Miles Morales", "PS5", "Action Adventure Open-World Single-Player Superhero", 1650.0, 11, "16+", "/images/products/item_6.jpg", False, "Action-adventure superhero story following Miles Morales mastering bio-electric venom powers in winter Manhattan."),
    ("Games", "God of War Ragnarok", "PS5", "Action Adventure RPG Story-Rich Mythology", 2750.0, 10, "18+", "/images/products/item_7.jpg", True, "Mythological action-adventure RPG following Kratos and Atreus across the Nine Realms with visceral melee combat."),
    ("Games", "Ghost of Tsushima Director's Cut", "PS5", "Action Adventure Open-World Samurai Stealth", 2100.0, 8, "18+", "/images/products/item_8.jpg", False, "Open-world samurai action adventure set in feudal Japan featuring katana swordplay, stealth tactics, and Iki Island expansion."),
    ("Games", "The Witcher 3: Wild Hunt Complete Edition", "PS5", "Action RPG Open-World Fantasy Story-Rich", 1550.0, 15, "18+", "/images/products/item_9.jpg", False, "Dark fantasy open-world RPG playing as monster hunter Geralt of Rivia with deep branching quests and expansions."),
    ("Games", "Elden Ring", "PS5", "Action RPG Open-World Dark-Fantasy Challenging", 2450.0, 2, "16+", "/images/products/item_10.jpg", True, "Challenging dark fantasy action RPG set in the Lands Between with vast open-world exploration and boss battles."),
    ("Games", "It Takes Two", "PS5", "Co-op Adventure Platformer Family Puzzle", 1350.0, 16, "12+", "/images/products/item_11.jpg", False, "Award-winning split-screen two-player co-op platformer adventure designed exclusively for couples, friends, and family."),
    ("Games", "Sackboy: A Big Adventure", "PS5", "Platformer Co-op Family Adventure", 1250.0, 13, "7+", "/images/products/item_12.jpg", False, "Colorful 3D family platformer adventure supporting up to four players in local couch co-op mode."),
    ("Games", "Crash Bandicoot 4: It's About Time", "PS4", "Platformer Family Adventure Single-Player", 1150.0, 9, "12+", "/images/products/item_13.jpg", False, "Fast-paced family platformer adventure with time-bending masks and classic obstacle challenges."),
    ("Games", "Gran Turismo 7", "PS5", "Racing Simulation Sports Multiplayer", 2350.0, 7, "3+", "/images/products/item_14.jpg", False, "Realistic driving and motorsport racing simulator featuring hundreds of cars, tuning, and split-screen multiplayer."),
    ("Games", "Need for Speed Unbound", "PS5", "Racing Arcade Action Multiplayer", 1400.0, 10, "12+", "/images/products/item_15.jpg", False, "High-speed arcade street racing game with custom car tuning, police chases, and stylized street art visuals."),
    ("Games", "Mortal Kombat 1", "PS5", "Fighting Action Multiplayer Co-op", 2200.0, 11, "18+", "/images/products/item_16.jpg", False, "Competitive martial arts fighting game with Kameo fighter assists, story campaign, and local two-player versus."),
    ("Games", "Tekken 8", "PS5", "Fighting Action Multiplayer Arcade", 2550.0, 8, "16+", "/images/products/item_17.jpg", False, "3D arcade fighting game featuring aggressive Heat system mechanics and local versus multiplayer."),
    ("Games", "Call of Duty: Modern Warfare III", "PS5", "Shooter FPS Action Multiplayer", 2600.0, 14, "18+", "/images/products/item_18.jpg", False, "First-person military shooter featuring tactical campaign missions, competitive multiplayer, and Zombies co-op."),
    ("Games", "Red Dead Redemption 2", "PS4", "Action Adventure Open-World Western Story-Rich", 1300.0, 20, "18+", "/images/products/item_19.jpg", False, "Epic open-world western action adventure following outlaw Arthur Morgan across the American frontier."),
    ("Games", "Hogwarts Legacy", "PS5", "Action RPG Open-World Fantasy Adventure Family", 2300.0, 12, "12+", "/images/products/item_20.jpg", False, "Open-world fantasy action RPG set in the wizarding world with spellcasting, potion brewing, and magical beasts."),
    ("Accessories", "DualSense Wireless Controller - Midnight Black", "PS5", "Controller Accessory Hardware Multiplayer", 3650.0, 22, "N/A", "/images/products/item_21.jpg", True, "Official Sony PS5 wireless controller with haptic feedback, adaptive triggers, and built-in microphone."),
    ("Accessories", "DualShock 4 Wireless Controller - Jet Black", "PS4", "Controller Accessory Hardware Multiplayer", 2150.0, 15, "N/A", "/images/products/item_22.jpg", False, "Official Sony PS4 wireless controller compatible with PS4 consoles and PS4 games on PS5."),
    ("Consoles", "PlayStation 5 Slim Console (Disc Edition 1TB)", "PS5", "Console Hardware Gaming", 27500.0, 4, "N/A", "/images/products/item_23.jpg", True, "Next-generation Sony PS5 Slim disc console with 1TB ultra-high-speed SSD, 4K 120Hz output, and one DualSense controller."),
    ("Accessories", "Pulse 3D Wireless Gaming Headset", "PS5", "Headset Audio Accessory Hardware", 4400.0, 3, "N/A", "/images/products/item_24.jpg", False, "Official wireless gaming headset fine-tuned for 3D Audio on PS5 consoles with dual noise-cancelling microphones."),
]


def seed_users(db: Session) -> dict[str, User]:
    accounts = [
        ("Tariq El-Masry (Super Admin)", "admin@playgrid.eg", "Admin@123", "super_admin", "+201000000001", "Cairo", "Nasr City, Cairo, Egypt"),
        ("Salma Mansour (Inventory)", "inventory@playgrid.eg", "Inv@123", "inventory_manager", "+201000000002", "Cairo", "Heliopolis, Cairo, Egypt"),
        ("Ziad El-Shenawy (Demo Player)", "player@playgrid.eg", "Player@123", "customer", "+201099887766", "Cairo", "Sheikh Zayed City, Giza, Egypt"),
        ("Ahmed Khaled", "ahmed@playgrid.eg", "Gamer@123", "customer", "+201011223344", "Cairo", "New Cairo, Fifth Settlement, Egypt"),
        ("Omar Farouk", "omar@playgrid.eg", "Gamer@123", "customer", "+201022334455", "Giza", "6th of October City, Giza, Egypt"),
        ("Youssef Nabil", "youssef@playgrid.eg", "Gamer@123", "customer", "+201033445566", "Alexandria", "Smouha, Alexandria, Egypt"),
    ]
    user_map: dict[str, User] = {}
    for full_name, email, password, role, phone, city, address in accounts:
        user = db.query(User).filter(User.email == email).first()
        if not user:
            user = User(
                full_name=full_name,
                email=email,
                password_hash=hash_password(password),
                role=role,
                phone=phone,
                city=city,
                shipping_address=address,
            )
            db.add(user)
            db.commit()
            db.refresh(user)
        user_map[email] = user
    return user_map


def seed_products_and_coupons(db: Session) -> None:
    if db.query(Product).count() == 0:
        for category, title, platform, tags, price, stock, pegi, image_url, featured, desc in LEGACY_CATALOG:
            db.add(
                Product(
                    category=category,
                    title=title,
                    slug=slugify(f"{title}-{platform}"),
                    platform=platform,
                    genres_tags=tags,
                    description=desc,
                    price_egp=price,
                    stock_qty=stock,
                    pegi_rating=pegi,
                    image_url=image_url,
                    is_featured=featured,
                )
            )
        db.commit()

    if db.query(Coupon).count() == 0:
        db.add_all([
            Coupon(code="PLAY10", discount_type="PERCENT", discount_value=10.0, min_order_egp=1000.0, max_uses=500),
            Coupon(code="CAIRO250", discount_type="FIXED_EGP", discount_value=250.0, min_order_egp=2000.0, max_uses=200),
        ])
        db.commit()


def seed_initial_audit_logs(db: Session, users: dict[str, User]) -> None:
    if db.query(AuditLog).count() == 0:
        admin = users["admin@playgrid.eg"]
        inv = users["inventory@playgrid.eg"]
        ahmed = users["ahmed@playgrid.eg"]
        log_audit_event(db, actor_id=admin.id, actor_email=admin.email, actor_role=admin.role, action="SYSTEM_INITIALIZED", entity_type="system", entity_id="playgrid-v2", details={"version": "2.0.0", "modules": ["auth", "audit", "vault", "gamepad"]}, ip_address="127.0.0.1")
        log_audit_event(db, actor_id=inv.id, actor_email=inv.email, actor_role=inv.role, action="CATALOG_SYNCED", entity_type="product", entity_id="batch-24", details={"count": 24, "currency": "EGP"}, ip_address="192.168.1.14")
        log_audit_event(db, actor_id=ahmed.id, actor_email=ahmed.email, actor_role=ahmed.role, action="USER_LOGIN_SUCCESS", entity_type="auth", entity_id=str(ahmed.id), details={"city": "Cairo"}, ip_address="41.33.112.90")


def seed_vault_devices(db: Session, users: dict[str, User]) -> None:
    if db.query(ConsoleVaultDevice).count() > 0:
        return

    ahmed = users["ahmed@playgrid.eg"]
    omar = users["omar@playgrid.eg"]
    youssef = users["youssef@playgrid.eg"]

    # 1. Clean PS5 Slim owned by Ahmed (ready for live OTP transfer demo to Omar)
    ps5_slim = ConsoleVaultDevice(
        serial_number="PS5-EG-2025-88412",
        owner_id=ahmed.id,
        device_type="PS5",
        model_name="PlayStation 5 Slim Disc Edition 1TB",
        status="CLEAN",
        purchase_date="2025-01-18",
        warranty_expiry="2027-01-18",
    )
    db.add(ps5_slim)
    db.commit()
    db.refresh(ps5_slim)
    append_vault_event(
        db,
        device_id=ps5_slim.id,
        actor_id=ahmed.id,
        event_type="REGISTERED",
        payload_dict={"serial_number": ps5_slim.serial_number, "model": ps5_slim.model_name, "status": "CLEAN"},
    )
    append_vault_event(
        db,
        device_id=ps5_slim.id,
        actor_id=ahmed.id,
        event_type="MAINTENANCE_LOG",
        payload_dict={"service_type": "Authorized Thermal Inspection", "technician_notes": "Liquid metal & fan nominal", "cost_egp": 450},
    )

    # 2. FLAGGED STOLEN PS5 Digital (shock-factor public serial check demo)
    ps5_stolen = ConsoleVaultDevice(
        serial_number="PS5-EG-2024-99104",
        owner_id=youssef.id,
        device_type="PS5",
        model_name="PlayStation 5 Digital Edition",
        status="FLAGGED_STOLEN",
        purchase_date="2024-06-10",
        warranty_expiry="2026-06-10",
        incident_notes="Stolen from Smouha apartment break-in. Do not purchase — contact Cairo/Alexandria Cybercrime Unit.",
        police_report_ref="EG-ALEX-2025-4410",
    )
    db.add(ps5_stolen)
    db.commit()
    db.refresh(ps5_stolen)
    append_vault_event(
        db,
        device_id=ps5_stolen.id,
        actor_id=youssef.id,
        event_type="REGISTERED",
        payload_dict={"serial_number": ps5_stolen.serial_number, "model": ps5_stolen.model_name, "status": "CLEAN"},
    )
    append_vault_event(
        db,
        device_id=ps5_stolen.id,
        actor_id=youssef.id,
        event_type="REPORTED_STOLEN",
        payload_dict={"status": "FLAGGED_STOLEN", "police_report_ref": ps5_stolen.police_report_ref, "incident_notes": ps5_stolen.incident_notes},
    )

    # 3. Transferred PS4 Pro showing full chain of custody
    ps4_pro = ConsoleVaultDevice(
        serial_number="PS4-EG-2023-44219",
        owner_id=omar.id,
        device_type="PS4",
        model_name="PlayStation 4 Pro 1TB Jet Black",
        status="CLEAN",
        purchase_date="2023-03-12",
        warranty_expiry="2025-03-12",
    )
    db.add(ps4_pro)
    db.commit()
    db.refresh(ps4_pro)
    append_vault_event(
        db,
        device_id=ps4_pro.id,
        actor_id=youssef.id,
        event_type="REGISTERED",
        payload_dict={"serial_number": ps4_pro.serial_number, "original_owner_id": youssef.id, "status": "CLEAN"},
    )
    append_vault_event(
        db,
        device_id=ps4_pro.id,
        actor_id=youssef.id,
        event_type="OWNERSHIP_TRANSFERRED",
        payload_dict={"from_owner_id": youssef.id, "to_owner_id": omar.id, "verification": "OTP-6-DIGIT"},
    )

    # 4. DualSense Edge Controller owned by Ahmed (for Gamepad Lab linking)
    dualsense_edge = ConsoleVaultDevice(
        serial_number="DS5-EG-2025-77301",
        owner_id=ahmed.id,
        device_type="DualSense",
        model_name="DualSense Edge Wireless Pro Controller",
        status="CLEAN",
        purchase_date="2025-02-05",
        warranty_expiry="2026-08-05",
    )
    db.add(dualsense_edge)
    db.commit()
    db.refresh(dualsense_edge)
    append_vault_event(
        db,
        device_id=dualsense_edge.id,
        actor_id=ahmed.id,
        event_type="REGISTERED",
        payload_dict={"serial_number": dualsense_edge.serial_number, "model": dualsense_edge.model_name, "status": "CLEAN"},
    )


def seed_gamepad_certificates(db: Session, users: dict[str, User]) -> None:
    if db.query(GamepadCertificate).count() > 0:
        return
    ahmed = users["ahmed@playgrid.eg"]
    issue_gamepad_certificate(
        db,
        issuer=ahmed,
        controller_name="DualSense Edge Wireless Pro Controller",
        connection_type="USB-C / Web Gamepad API",
        left_drift_pct=1.2,
        right_drift_pct=1.6,
        l2_max_pressure=100.0,
        r2_max_pressure=100.0,
        buttons_tested_count=16,
        total_buttons_count=16,
        polling_rate_hz=250.0,
        is_simulated=False,
        linked_serial_number="DS5-EG-2025-77301",
        telemetry_dict={"drift_test_duration_s": 3.0, "rumble_tested": True, "notes": "Factory-grade stick response"},
        forced_cert_code="PG-CERT-DEMO01",
    )


def run_seed():
    init_db()
    db = SessionLocal()
    try:
        seed_all_idempotent(db)
        print("[PlayGrid EG v2.1] Full ecosystem seed completed successfully (idempotent).")
    finally:
        db.close()


def seed_player_demo_showcase(db: Session, users: dict[str, User]) -> None:
    """Ensure player@playgrid.eg has Vault hardware, a Grade-A certificate, a price-drop alert,
    an active visual-tracking order, and a Trade-In queue record for instant defense evaluation.
    """
    import json

    player = users.get("player@playgrid.eg")
    if not player:
        return

    # 1. Vault hardware passport for player@playgrid.eg
    if not db.query(ConsoleVaultDevice).filter(ConsoleVaultDevice.serial_number == "PS5-EG-2026-50110").first():
        ps5 = ConsoleVaultDevice(
            serial_number="PS5-EG-2026-50110",
            owner_id=player.id,
            device_type="PS5",
            model_name="PlayStation 5 Slim Disc Edition 1TB",
            status="CLEAN",
            purchase_date="2026-01-12",
            warranty_expiry="2028-01-12",
        )
        db.add(ps5)
        db.commit()
        db.refresh(ps5)
        append_vault_event(
            db,
            device_id=ps5.id,
            actor_id=player.id,
            event_type="REGISTERED",
            payload_dict={"serial_number": ps5.serial_number, "model": ps5.model_name, "status": "CLEAN"},
        )

    if not db.query(ConsoleVaultDevice).filter(ConsoleVaultDevice.serial_number == "DS5-EG-2026-50111").first():
        pad = ConsoleVaultDevice(
            serial_number="DS5-EG-2026-50111",
            owner_id=player.id,
            device_type="DualSense",
            model_name="DualSense Wireless Controller - Midnight Black",
            status="CLEAN",
            purchase_date="2026-02-01",
            warranty_expiry="2027-08-01",
        )
        db.add(pad)
        db.commit()
        db.refresh(pad)
        append_vault_event(
            db,
            device_id=pad.id,
            actor_id=player.id,
            event_type="REGISTERED",
            payload_dict={"serial_number": pad.serial_number, "model": pad.model_name, "status": "CLEAN"},
        )

    # 2. Grade-A Diagnostic Certificate linked to player's DualSense
    if not db.query(GamepadCertificate).filter(GamepadCertificate.cert_code == "PG-CERT-PLAYER1").first():
        issue_gamepad_certificate(
            db,
            issuer=player,
            controller_name="DualSense Wireless Controller - Midnight Black",
            connection_type="USB-C / Web Gamepad API",
            left_drift_pct=1.4,
            right_drift_pct=1.8,
            l2_max_pressure=100.0,
            r2_max_pressure=100.0,
            buttons_tested_count=16,
            total_buttons_count=16,
            polling_rate_hz=250.0,
            is_simulated=False,
            linked_serial_number="DS5-EG-2026-50111",
            telemetry_dict={"notes": "Grade-A calibrated controller"},
            forced_cert_code="PG-CERT-PLAYER1",
            advanced_metrics={
                "left_circularity_error_pct": 6.4,
                "right_circularity_error_pct": 7.1,
                "l2_linearity_pct": 98.4,
                "r2_linearity_pct": 97.9,
                "avg_input_latency_ms": 4.2,
                "haptics_passed": True,
            },
        )

    # 3. Wishlist Price-Drop Alert demo (saved at a higher price so badge lights up immediately)
    first_game = db.query(Product).filter(Product.category == "Games").order_by(Product.id.asc()).first()
    second_game = db.query(Product).filter(Product.category == "Games").order_by(Product.id.desc()).first()
    if first_game and not db.query(Wishlist).filter(Wishlist.user_id == player.id, Wishlist.product_id == first_game.id).first():
        db.add(
            Wishlist(
                user_id=player.id,
                product_id=first_game.id,
                price_at_add_egp=round(first_game.price_egp + 450.0, 2),
            )
        )
    if second_game and second_game.id != (first_game.id if first_game else 0):
        if not db.query(Wishlist).filter(Wishlist.user_id == player.id, Wishlist.product_id == second_game.id).first():
            db.add(
                Wishlist(
                    user_id=player.id,
                    product_id=second_game.id,
                    price_at_add_egp=round(second_game.price_egp + 300.0, 2),
                )
            )
    db.commit()

    # 4. Sample Trade-In Quote in Admin Approval Queue
    if not db.query(TradeInQuote).filter(TradeInQuote.quote_code == "PG-TRD-DEMO01").first():
        db.add(
            TradeInQuote(
                quote_code="PG-TRD-DEMO01",
                user_id=player.id,
                device_category="CONTROLLER",
                device_model="DualSense Wireless Controller (PS5)",
                condition_grade="MINT",
                cert_code="PG-CERT-PLAYER1",
                cert_health_grade="A",
                cert_max_drift_pct=1.8,
                base_value_egp=2150.0,
                condition_multiplier=1.0,
                cert_bonus_multiplier=1.15,
                trade_in_value_egp=2472.5,
                target_price_egp=3650.0,
                net_payable_egp=1177.5,
                status="PENDING_INSPECTION",
            )
        )
        db.commit()

    # 5. Live Order with 4-Stage Tracking Timeline (Confirmed -> Diagnostic Verified -> Out for Delivery)
    if first_game and not db.query(Order).filter(Order.order_number == "PG-ORD-DEMO-01").first():
        demo_order = Order(
            order_number="PG-ORD-DEMO-01",
            user_id=player.id,
            subtotal_egp=first_game.price_egp,
            discount_egp=0.0,
            total_egp=first_game.price_egp,
            payment_method="INSTAPAY",
            payment_reference="IPN-DEMO-90421",
            status="OUT_FOR_DELIVERY",
            shipping_snapshot_json=json.dumps(
                {
                    "full_name": player.full_name,
                    "phone": player.phone,
                    "city": player.city,
                    "shipping_address": player.shipping_address,
                    "notes": "Call before arrival at Sheikh Zayed gate.",
                }
            ),
        )
        db.add(demo_order)
        db.flush()
        db.add(
            OrderItem(
                order_id=demo_order.id,
                product_id=first_game.id,
                quantity=1,
                unit_price_egp=first_game.price_egp,
            )
        )
        for st, note in [
            ("PLACED", "Order placed via INSTAPAY (Ref: IPN-DEMO-90421)."),
            ("CONFIRMED", "Payment verified by Cairo Fulfillment Hub."),
            ("DIAGNOSTIC_VERIFIED", "Hardware & disc seal passed PlayGrid QA lab inspection."),
            ("OUT_FOR_DELIVERY", "Courier dispatched to Sheikh Zayed City."),
        ]:
            db.add(OrderStatusEvent(order_id=demo_order.id, status=st, note=note))
        db.commit()

    # 6. Expanded Egyptian Gaming Catalog (+12 rich SKUs so storefront feels deep & comprehensive)
    expanded_skus = [
        ("Consoles", "PlayStation 5 Pro Console (2TB SSD)", "PS5", "Console Hardware 4K Ray-Tracing Gaming", 39500.0, 3, "N/A", "/images/products/item_23.jpg", True, "Flagship Sony PS5 Pro with 2TB ultra-fast SSD, PSSR AI upscaling, and enhanced ray tracing for 4K 120Hz gaming."),
        ("Accessories", "DualSense Edge Wireless Pro Controller", "PS5", "Controller Pro Accessory Hardware Esports", 9800.0, 4, "N/A", "/images/products/item_21.jpg", True, "Customizable Sony pro controller with replaceable stick modules, back paddles, and adjustable trigger stops."),
        ("Accessories", "DualSense Wireless Controller - Cosmic Red", "PS5", "Controller Accessory Hardware Multiplayer", 3750.0, 14, "N/A", "/images/products/item_21.jpg", False, "Official PS5 Cosmic Red DualSense with adaptive triggers and immersive haptic feedback."),
        ("Accessories", "PlayStation Portal Remote Player", "PS5", "Handheld Streaming Accessory Hardware", 11900.0, 2, "N/A", "/images/products/item_24.jpg", True, "Dedicated 8-inch 1080p 60fps Remote Player with full DualSense haptics for playing PS5 anywhere over Wi-Fi."),
        ("Games", "Black Myth: Wukong", "PS5", "Action RPG Mythology Soulslike Single-Player", 2950.0, 11, "16+", "/images/products/item_10.jpg", True, "Next-gen action RPG rooted in Chinese mythology featuring staff combat, transformations, and epic boss battles."),
        ("Games", "Astro Bot", "PS5", "Platformer Family Adventure Exclusive", 2500.0, 15, "7+", "/images/products/item_12.jpg", True, "Award-winning PS5 platformer showcasing DualSense adaptive triggers and haptics across 50+ vibrant planets."),
        ("Games", "Grand Theft Auto V (PS5 Expanded & Enhanced)", "PS5", "Open-World Action Adventure Multiplayer", 1650.0, 19, "18+", "/images/products/item_19.jpg", False, "Los Santos in 4K 60fps with ray tracing, faster loading, and GTA Online multiplayer."),
        ("Games", "Cyberpunk 2077: Ultimate Edition", "PS5", "Action RPG Open-World Sci-Fi Story-Rich", 2350.0, 9, "18+", "/images/products/item_9.jpg", False, "Includes the base game and Phantom Liberty spy-thriller expansion set in Night City."),
        ("Games", "Horizon Forbidden West Complete Edition", "PS5", "Action Adventure Open-World RPG Sci-Fi", 2250.0, 8, "16+", "/images/products/item_8.jpg", False, "Explore the majestic frontier as Aloy with Burning Shores expansion included."),
        ("Games", "Resident Evil 4 Remake", "PS5", "Survival Horror Action Shooter Single-Player", 1950.0, 12, "18+", "/images/products/item_18.jpg", False, "Reimagined survival horror masterpiece with modernized gameplay and crisp PS5 visuals."),
        ("Games", "FC 25 + Midnight DualSense Squad Pack", "PS5", "Sports Football Bundle Multiplayer Co-op", 5850.0, 5, "3+", "/images/products/item_1.jpg", True, "Best-value Egyptian couch multiplayer bundle pairing EA Sports FC 25 with an extra Midnight Black DualSense."),
        ("Games", "UFC 5", "PS5", "Sports Fighting Multiplayer Arcade", 2100.0, 10, "18+", "/images/products/item_16.jpg", False, "Frostbite-powered MMA fighting simulation with Real Impact System and local two-player fights."),
    ]
    for category, title, platform, tags, price, stock, pegi, image_url, featured, desc in expanded_skus:
        slug = slugify(f"{title}-{platform}")
        if not db.query(Product).filter(Product.slug == slug).first():
            db.add(
                Product(
                    category=category,
                    title=title,
                    slug=slug,
                    platform=platform,
                    genres_tags=tags,
                    description=desc,
                    price_egp=price,
                    stock_qty=stock,
                    pegi_rating=pegi,
                    image_url=image_url,
                    is_featured=featured,
                )
            )
    db.commit()


def seed_all_idempotent(db: Session) -> None:
    """Idempotently seed Roles 1-4 + demo personas + Admin BI analytics for local & cloud startup."""
    from app.services.role2_seed import seed_role2_storefront

    users = seed_users(db)
    seed_products_and_coupons(db)
    seed_vault_devices(db, users)
    seed_gamepad_certificates(db, users)
    seed_initial_audit_logs(db, users)
    if db.query(ProductTrustProfile).count() == 0:
        seed_role2_storefront(db)
    seed_player_demo_showcase(db, users)

    # Seed 30-day Admin BI analytics orders if not yet populated
    if not db.query(Order).filter(Order.order_number.like("PG-BI-DEMO-%")).first():
        import random
        from seed_admin_bi_demo import seed_orders, seed_recommendation_logs, seed_returns, seed_search_gaps

        customers = db.query(User).filter(User.role == "customer").all()
        products = db.query(Product).all()
        if customers and products:
            rng = random.Random(2026)
            orders = seed_orders(db, rng, customers, products)
            seed_returns(db, rng, orders)
            seed_search_gaps(db)
            db.commit()
            seed_recommendation_logs(db, customers, rng)


if __name__ == "__main__":
    run_seed()
