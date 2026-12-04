"""Standalone idempotent Role 2 seed runner compatible with existing Role 1 database."""

from app.database import SessionLocal, init_db
from app.models.commerce import Product
from app.services.role2_seed import seed_role2_storefront
from seed import run_seed


def main() -> None:
    """Ensure baseline data and Role 2 storefront seed records exist idempotently."""
    init_db()
    db = SessionLocal()
    try:
        if db.query(Product).count() == 0:
            db.close()
            run_seed()
            db = SessionLocal()
        seed_role2_storefront(db)
        print("[PlayGrid EG v2] Role 2 storefront seed completed successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
