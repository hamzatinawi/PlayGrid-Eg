from sqlalchemy.orm import Session

from app.models.commerce import Product, Review
from app.models.gamepad import GamepadCertificate
from app.models.storefront import ProductTrustProfile
from app.models.user import User
from app.models.vault import ConsoleVaultDevice
from app.services.gamepad_service import issue_gamepad_certificate
from app.services.hash_chain import append_vault_event
from app.services.squad_service import seed_sample_squad_bundles

ARABIC_KEYWORD_BY_SLUG_FRAGMENT = [
    ("fc-25", "فيفا 25 كورة كرة قدم بلايستيشن 5 تعاوني"),
    ("fc-24", "فيفا 24 كورة كرة قدم بلايستيشن 5"),
    ("pes-2021", "بيس 2021 كورة كرة قدم بلايستيشن 4"),
    ("nba-2k25", "سلة كرة سلة رياضه بلايستيشن 5"),
    ("spider-man-2", "سبايدرمان 2 اكشن مغامرات عالم مفتوح بلايستيشن 5"),
    ("miles-morales", "سبايدرمان مايلز موراليس اكشن بلايستيشن 5"),
    ("god-of-war", "جود اوف وار راجناروك كريتوس اكشن مغامرات"),
    ("ghost-of-tsushima", "شبح تسوشيما ساموراي اكشن عالم مفتوح"),
    ("witcher-3", "ذا ويتشر 3 ار بي جي فانتازيا عالم مفتوح"),
    ("elden-ring", "الدن رينج ار بي جي تحدي فانتازيا"),
    ("it-takes-two", "ات تيكس تو تعاوني اتنين لاعبين عائلي"),
    ("sackboy", "ساك بوي مغامرات عائلي تعاوني"),
    ("crash-bandicoot", "كراش بانديكوت مغامرات بلايستيشن 4"),
    ("gran-turismo", "جران توريزمو 7 سباق سيارات محاكاه"),
    ("need-for-speed", "نيد فور سبيد سباق سيارات"),
    ("mortal-kombat", "مورتال كومبات 1 قتال"),
    ("tekken-8", "تيكن 8 قتال اركيد"),
    ("modern-warfare", "كول اوف ديوتي حرب شوتر تصويب"),
    ("red-dead", "ريد ديد ريدمبشن 2 عالم مفتوح مغامرات"),
    ("hogwarts", "هوجورتس ليجاسي هاري بوتر سحر ار بي جي"),
    ("dualsense", "دراع يد تحكم دوال سينس اصلي سوني بلايستيشن 5"),
    ("dualshock", "دراع يد تحكم دوال شوك بلايستيشن 4"),
    ("playstation-5", "بلايستيشن 5 سوني جهاز كونسول سليم"),
    ("pulse-3d", "سماعة بالس 3 دي صوت لاسلكي هيدست"),
]

PRE_OWNED_ITEMS = [
    {
        "category": "Consoles",
        "title": "PlayStation 5 Slim 1TB (Verified Pre-Owned)",
        "slug": "ps5-slim-1tb-verified-pre-owned",
        "platform": "PS5",
        "genres_tags": "Console Hardware Pre-Owned Vault-Verified",
        "description": "Inspector-certified PS5 Slim Disc 1TB console with clean SHA-256 Serial Vault provenance, fresh thermal check, and 6-month PlayGrid EG warranty.",
        "price_egp": 21900.0,
        "stock_qty": 3,
        "pegi_rating": "N/A",
        "image_url": "/images/products/item_23.jpg",
        "is_featured": True,
        "condition": "VERIFIED_PRE_OWNED",
        "condition_grade": "MINT",
        "linked_serial_number": "PS5-EG-2025-88412",
        "linked_cert_code": None,
        "arabic_keywords": "بلايستيشن 5 سليم مستعمل مضمون مفحوص كسر زيرو سوني جهاز",
        "warranty_months": 6,
        "inspection_summary": "SHA-256 Serial Vault CLEAN · Authorized Thermal & Liquid-Metal Inspection Passed",
    },
    {
        "category": "Accessories",
        "title": "DualSense Edge Wireless Pro (Verified Pre-Owned)",
        "slug": "dualsense-edge-pro-verified-pre-owned",
        "platform": "PS5",
        "genres_tags": "Controller Accessory Hardware Pre-Owned Certified",
        "description": "Pro-grade DualSense Edge tested in PlayGrid Gamepad Lab (Grade A, <2% stick drift, 250Hz USB-C polling) with linked Serial Vault ownership passport.",
        "price_egp": 5400.0,
        "stock_qty": 4,
        "pegi_rating": "N/A",
        "image_url": "/images/products/item_25.jpg",
        "is_featured": True,
        "condition": "VERIFIED_PRE_OWNED",
        "condition_grade": "MINT",
        "linked_serial_number": "DS5-EG-2025-77301",
        "linked_cert_code": "PG-CERT-DEMO01",
        "arabic_keywords": "دراع دوال سينس ايدج برو مستعمل مضمون مفحوص بلايستيشن 5",
        "warranty_months": 6,
        "inspection_summary": "Serial Vault CLEAN + Gamepad Lab Grade A (1.6% max drift, 100% triggers)",
    },
    {
        "category": "Accessories",
        "title": "DualSense Cosmic Red (0% Drift Certified Pre-Owned)",
        "slug": "dualsense-cosmic-red-zero-drift-pre-owned",
        "platform": "PS5",
        "genres_tags": "Controller Accessory Hardware Hall-Effect Pre-Owned",
        "description": "Hall-effect recalibrated DualSense Cosmic Red controller certified at 0.0% stick drift in PlayGrid Gamepad Lab with clean Serial Vault passport.",
        "price_egp": 2650.0,
        "stock_qty": 6,
        "pegi_rating": "N/A",
        "image_url": "/images/products/item_26.jpg",
        "is_featured": True,
        "condition": "VERIFIED_PRE_OWNED",
        "condition_grade": "MINT",
        "linked_serial_number": "DS5-EG-2025-00010",
        "linked_cert_code": "PG-CERT-ZERO01",
        "arabic_keywords": "دراع دوال سينس احمر بدون دريفت مستعمل مضمون مفحوص بلايستيشن 5",
        "warranty_months": 6,
        "inspection_summary": "Gamepad Lab 0% Drift Certified (Grade A · 100/100) + Serial Vault CLEAN",
    },
    {
        "category": "Consoles",
        "title": "PlayStation 4 Pro 1TB Jet Black (Verified Pre-Owned)",
        "slug": "ps4-pro-1tb-verified-pre-owned",
        "platform": "PS4",
        "genres_tags": "Console Hardware Pre-Owned 4K",
        "description": "Tested PS4 Pro 1TB console with verified OTP ownership history in PlayGrid Serial Vault and 6-month hardware coverage.",
        "price_egp": 11500.0,
        "stock_qty": 4,
        "pegi_rating": "N/A",
        "image_url": "/images/products/item_27.jpg",
        "is_featured": False,
        "condition": "VERIFIED_PRE_OWNED",
        "condition_grade": "GOOD",
        "linked_serial_number": "PS4-EG-2023-44219",
        "linked_cert_code": None,
        "arabic_keywords": "بلايستيشن 4 برو مستعمل مضمون سوني جهاز كونسول",
        "warranty_months": 6,
        "inspection_summary": "OTP-Verified Chain of Custody in Serial Vault · Quiet Fan Benchmark Passed",
    },
]


def _ensure_zero_drift_vault_and_cert(db: Session) -> None:
    """Ensure Role 2's 0% drift demo hardware & certificate exist idempotently."""
    ahmed = db.query(User).filter(User.email == "ahmed@playgrid.eg").first()
    if not ahmed:
        return

    serial = "DS5-EG-2025-00010"
    dev = db.query(ConsoleVaultDevice).filter(ConsoleVaultDevice.serial_number == serial).first()
    if not dev:
        dev = ConsoleVaultDevice(
            serial_number=serial,
            owner_id=ahmed.id,
            device_type="DualSense",
            model_name="DualSense Wireless Controller - Cosmic Red",
            status="CLEAN",
            purchase_date="2025-03-01",
            warranty_expiry="2027-03-01",
        )
        db.add(dev)
        db.commit()
        db.refresh(dev)
        append_vault_event(
            db,
            device_id=dev.id,
            actor_id=ahmed.id,
            event_type="REGISTERED",
            payload_dict={"serial_number": serial, "model": dev.model_name, "status": "CLEAN"},
        )

    cert_code = "PG-CERT-ZERO01"
    cert = db.query(GamepadCertificate).filter(GamepadCertificate.cert_code == cert_code).first()
    if not cert:
        issue_gamepad_certificate(
            db,
            issuer=ahmed,
            controller_name="DualSense Wireless Controller - Cosmic Red",
            connection_type="USB-C / Web Gamepad API",
            left_drift_pct=0.0,
            right_drift_pct=0.0,
            l2_max_pressure=100.0,
            r2_max_pressure=100.0,
            buttons_tested_count=16,
            total_buttons_count=16,
            polling_rate_hz=250.0,
            is_simulated=False,
            linked_serial_number=serial,
            telemetry_dict={"hall_effect_recalibrated": True, "notes": "0.0% radial drift verified"},
            forced_cert_code=cert_code,
        )


def _derive_arabic_keywords(product: Product) -> str:
    slug_low = product.slug.lower()
    matched = [kw for frag, kw in ARABIC_KEYWORD_BY_SLUG_FRAGMENT if frag in slug_low]
    if not matched:
        if product.category == "Games":
            matched.append("لعبه العاب بلايستيشن جديد")
        elif product.category == "Consoles":
            matched.append("جهاز كونسول بلايستيشن سوني جديد")
        else:
            matched.append("اكسسوارات دراع سماعه بلايستيشن")
    return " ".join(matched) + " جديد"


def seed_role2_storefront(db: Session) -> None:
    """Idempotently seed Role 2 trust profiles, verified pre-owned listings, and sample reviews."""
    _ensure_zero_drift_vault_and_cert(db)

    # 1. Seed verified pre-owned listings if missing & sync realistic product images
    image_backfills = {
        "gran-turismo-7-ps5": "/images/products/item_14.jpg",
        "dualsense-wireless-controller-midnight-black-ps5": "/images/products/item_21.jpg",
        "dualshock-4-wireless-controller-jet-black-ps4": "/images/products/item_22.jpg",
    }
    for slug_key, img_path in image_backfills.items():
        existing_prod = db.query(Product).filter(Product.slug == slug_key).first()
        if existing_prod and not existing_prod.image_url:
            existing_prod.image_url = img_path
            db.commit()

    for item in PRE_OWNED_ITEMS:
        product = db.query(Product).filter(Product.slug == item["slug"]).first()
        if not product:
            product = Product(
                category=item["category"],
                title=item["title"],
                slug=item["slug"],
                platform=item["platform"],
                genres_tags=item["genres_tags"],
                description=item["description"],
                price_egp=item["price_egp"],
                stock_qty=item["stock_qty"],
                pegi_rating=item["pegi_rating"],
                image_url=item["image_url"],
                is_featured=item["is_featured"],
            )
            db.add(product)
            db.commit()
            db.refresh(product)
        elif product.image_url != item["image_url"]:
            product.image_url = item["image_url"]
            db.commit()

        profile = db.query(ProductTrustProfile).filter(ProductTrustProfile.product_id == product.id).first()
        if not profile:
            db.add(
                ProductTrustProfile(
                    product_id=product.id,
                    condition=item["condition"],
                    condition_grade=item["condition_grade"],
                    linked_serial_number=item["linked_serial_number"],
                    linked_cert_code=item["linked_cert_code"],
                    arabic_keywords=item["arabic_keywords"],
                    warranty_months=item["warranty_months"],
                    inspection_summary=item["inspection_summary"],
                )
            )
            db.commit()

    # 2. Ensure all existing products have a ProductTrustProfile with Arabic keywords
    existing_profile_ids = {p.product_id for p in db.query(ProductTrustProfile.product_id).all()}
    all_products = db.query(Product).all()
    added_profiles = False
    for prod in all_products:
        if prod.id not in existing_profile_ids:
            db.add(
                ProductTrustProfile(
                    product_id=prod.id,
                    condition="NEW",
                    condition_grade="FACTORY_SEALED",
                    arabic_keywords=_derive_arabic_keywords(prod),
                    warranty_months=12,
                    inspection_summary="Official PlayGrid EG Sealed Retail Stock",
                )
            )
            added_profiles = True
    if added_profiles:
        db.commit()

    # 3. Seed sample reviews idempotently if empty
    if db.query(Review).count() == 0 and all_products:
        ahmed = db.query(User).filter(User.email == "ahmed@playgrid.eg").first()
        omar = db.query(User).filter(User.email == "omar@playgrid.eg").first()
        if ahmed and omar:
            fc25 = db.query(Product).filter(Product.slug.ilike("%fc-25%")).first()
            zero_pad = db.query(Product).filter(Product.slug == "dualsense-cosmic-red-zero-drift-pre-owned").first()
            if fc25:
                db.add(
                    Review(
                        user_id=ahmed.id,
                        product_id=fc25.id,
                        rating=5,
                        title="Fast delivery in New Cairo",
                        comment="Sealed Arabic/English cover, 5v5 Rush local co-op runs flawlessly on PS5.",
                        verified_purchase=True,
                    )
                )
            if zero_pad:
                db.add(
                    Review(
                        user_id=omar.id,
                        product_id=zero_pad.id,
                        rating=5,
                        title="Zero drift verified in Gamepad Lab!",
                        comment="Scanned the QR code before buying—both analog sticks held 0.0% deadzone drift.",
                        verified_purchase=True,
                    )
                )
            db.commit()

    # 4. Seed sample Squad Split-Cost Bundle idempotently
    seed_sample_squad_bundles(db)
