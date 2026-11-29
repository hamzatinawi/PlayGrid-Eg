import re
from sqlalchemy.orm import Session

from app.core.audit import log_audit_event
from app.core.security import hash_password
from app.database import SessionLocal, init_db
from app.models.commerce import Coupon, Product
from app.models.user import AuditLog, User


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
    ("Games", "Elden Ring", "PS5", "Action RPG Open-World Dark-Fantasy Challenging", 2450.0, 6, "16+", "/images/products/item_10.jpg", True, "Challenging dark fantasy action RPG set in the Lands Between with vast open-world exploration and boss battles."),
    ("Games", "It Takes Two", "PS5", "Co-op Adventure Platformer Family Puzzle", 1350.0, 16, "12+", "/images/products/item_11.jpg", False, "Award-winning split-screen two-player co-op platformer adventure designed exclusively for couples, friends, and family."),
    ("Games", "Sackboy: A Big Adventure", "PS5", "Platformer Co-op Family Adventure", 1250.0, 13, "7+", "/images/products/item_12.jpg", False, "Colorful 3D family platformer adventure supporting up to four players in local couch co-op mode."),
    ("Games", "Crash Bandicoot 4: It's About Time", "PS4", "Platformer Family Adventure Single-Player", 1150.0, 9, "12+", "/images/products/item_13.jpg", False, "Fast-paced family platformer adventure with time-bending masks and classic obstacle challenges."),
    ("Games", "Gran Turismo 7", "PS5", "Racing Simulation Sports Multiplayer", 2350.0, 7, "3+", "", False, "Realistic driving and motorsport racing simulator featuring hundreds of cars, tuning, and split-screen multiplayer."),
    ("Games", "Need for Speed Unbound", "PS5", "Racing Arcade Action Multiplayer", 1400.0, 10, "12+", "/images/products/item_15.jpg", False, "High-speed arcade street racing game with custom car tuning, police chases, and stylized street art visuals."),
    ("Games", "Mortal Kombat 1", "PS5", "Fighting Action Multiplayer Co-op", 2200.0, 11, "18+", "/images/products/item_16.jpg", False, "Competitive martial arts fighting game with Kameo fighter assists, story campaign, and local two-player versus."),
    ("Games", "Tekken 8", "PS5", "Fighting Action Multiplayer Arcade", 2550.0, 8, "16+", "/images/products/item_17.jpg", False, "3D arcade fighting game featuring aggressive Heat system mechanics and local versus multiplayer."),
    ("Games", "Call of Duty: Modern Warfare III", "PS5", "Shooter FPS Action Multiplayer", 2600.0, 14, "18+", "/images/products/item_18.jpg", False, "First-person military shooter featuring tactical campaign missions, competitive multiplayer, and Zombies co-op."),
    ("Games", "Red Dead Redemption 2", "PS4", "Action Adventure Open-World Western Story-Rich", 1300.0, 20, "18+", "/images/products/item_19.jpg", False, "Epic open-world western action adventure following outlaw Arthur Morgan across the American frontier."),
    ("Games", "Hogwarts Legacy", "PS5", "Action RPG Open-World Fantasy Adventure Family", 2300.0, 12, "12+", "/images/products/item_20.jpg", False, "Open-world fantasy action RPG set in the wizarding world with spellcasting, potion brewing, and magical beasts."),
    ("Accessories", "DualSense Wireless Controller - Midnight Black", "PS5", "Controller Accessory Hardware Multiplayer", 3650.0, 22, "N/A", "", True, "Official Sony PS5 wireless controller with haptic feedback, adaptive triggers, and built-in microphone."),
    ("Accessories", "DualShock 4 Wireless Controller - Jet Black", "PS4", "Controller Accessory Hardware Multiplayer", 2150.0, 15, "N/A", "", False, "Official Sony PS4 wireless controller compatible with PS4 consoles and PS4 games on PS5."),
    ("Consoles", "PlayStation 5 Slim Console (Disc Edition 1TB)", "PS5", "Console Hardware Gaming", 27500.0, 5, "N/A", "/images/products/item_23.jpg", True, "Next-generation Sony PS5 Slim disc console with 1TB ultra-high-speed SSD, 4K 120Hz output, and one DualSense controller."),
    ("Accessories", "Pulse 3D Wireless Gaming Headset", "PS5", "Headset Audio Accessory Hardware", 4400.0, 9, "N/A", "/images/products/item_24.jpg", False, "Official wireless gaming headset fine-tuned for 3D Audio on PS5 consoles with dual noise-cancelling microphones."),
]


def seed_users(db: Session) -> dict[str, User]:
    accounts = [
        ("Tariq El-Masry (Super Admin)", "admin@playgrid.eg", "Admin@123", "super_admin", "+201000000001", "Cairo", "Nasr City, Cairo, Egypt"),
        ("Salma Mansour (Inventory)", "inventory@playgrid.eg", "Inv@123", "inventory_manager", "+201000000002", "Cairo", "Heliopolis, Cairo, Egypt"),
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


def run_seed():
    init_db()
    db = SessionLocal()
    try:
        users = seed_users(db)
        seed_products_and_coupons(db)
        seed_initial_audit_logs(db, users)
        print("[PlayGrid EG v2] Seed completed successfully (idempotent).")
    finally:
        db.close()


if __name__ == "__main__":
    run_seed()
