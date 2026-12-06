from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database import SessionLocal, get_db, init_db
from app.models.commerce import Product
from app.models.storefront import ProductTrustProfile
from app.models.vault import VaultEvent
from app.routers import admin_bi, audit, auth, cart, coupons, gamepad, orders, products, squad_bundles, trade_in, vault, viewer3d, wishlist
from app.services.role2_seed import seed_role2_storefront


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize SQLAlchemy tables cleanly on startup and enrich Role 2 storefront metadata."""
    init_db()
    db = SessionLocal()
    try:
        if db.query(Product).count() > 0 and db.query(ProductTrustProfile).count() == 0:
            seed_role2_storefront(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Enterprise Gaming E-Commerce, Cryptographic Serial Vault & Live Hardware Diagnostics Ecosystem.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_origin_regex=r"https?://.*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", tags=["System"])
def health_check(db: Session = Depends(get_db)):
    """Verify database connectivity and report cryptographic vault block count."""
    db.execute(text("SELECT 1"))
    vault_blocks = db.query(VaultEvent).count()
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "database": "connected",
        "vault_ledger_blocks": vault_blocks,
    }


# === ROLE 1 ROUTERS (Integration, Security, Vault & Hardware Lab) ===
app.include_router(auth.router, prefix="/api")
app.include_router(audit.router, prefix="/api")
app.include_router(vault.router, prefix="/api")
app.include_router(gamepad.router, prefix="/api")

# === TEAMMATE ROUTERS (Roles 2, 3 & 4 — Plug in new domain routers below) ===
app.include_router(products.router, prefix="/api")
app.include_router(wishlist.router, prefix="/api")
app.include_router(viewer3d.router, prefix="/api")
app.include_router(squad_bundles.router, prefix="/api")
app.include_router(trade_in.router, prefix="/api")
app.include_router(cart.router, prefix="/api")
app.include_router(coupons.router, prefix="/api")
app.include_router(orders.router, prefix="/api")
app.include_router(admin_bi.router, prefix="/api")  # Role 4 — Admin BI & Analytics
