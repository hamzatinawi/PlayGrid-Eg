from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database import SessionLocal, engine, get_db, init_db
from app.models.commerce import Product
from app.models.vault import VaultEvent
from app.routers import (
    admin_bi,
    audit,
    auth,
    cart,
    coupons,
    gamepad,
    orders,
    products,
    squad_bundles,
    trade_in,
    vault,
    viewer3d,
    wishlist,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize SQLAlchemy schema, evolve additive columns, and idempotently seed demo data."""
    init_db()
    if settings.AUTO_SEED and not app.dependency_overrides:
        from seed import seed_all_idempotent

        db = SessionLocal()
        try:
            seed_all_idempotent(db)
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
    allow_origin_regex=settings.CORS_ORIGIN_REGEX or None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", tags=["System"])
def health_check(db: Session = Depends(get_db)):
    """Verify database connectivity, catalog readiness, and single-origin UI status."""
    db.execute(text("SELECT 1"))
    vault_blocks = db.query(VaultEvent).count()
    products_count = db.query(Product).count()
    dist_index = Path(settings.FRONTEND_DIST_DIR) / "index.html"
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
        "database": "connected",
        "database_dialect": engine.dialect.name,
        "products_seeded": products_count,
        "vault_ledger_blocks": vault_blocks,
        "demo_mode": settings.DEMO_MODE,
        "single_origin_ui": bool(settings.SERVE_FRONTEND and dist_index.is_file()),
    }


# === ROLE 1 ROUTERS (Integration, Security, Vault & Hardware Lab) ===
app.include_router(auth.router, prefix="/api")
app.include_router(audit.router, prefix="/api")
app.include_router(vault.router, prefix="/api")
app.include_router(gamepad.router, prefix="/api")

# === TEAMMATE ROUTERS (Roles 2, 3 & 4 — Storefront, Checkout, Orders & Admin BI) ===
app.include_router(products.router, prefix="/api")
app.include_router(wishlist.router, prefix="/api")
app.include_router(viewer3d.router, prefix="/api")
app.include_router(squad_bundles.router, prefix="/api")
app.include_router(trade_in.router, prefix="/api")
app.include_router(cart.router, prefix="/api")
app.include_router(coupons.router, prefix="/api")
app.include_router(orders.router, prefix="/api")
app.include_router(admin_bi.router, prefix="/api")


# === SINGLE-ORIGIN PRODUCTION SPA SERVING (Vite frontend/dist) ===
@app.get("/{full_path:path}", include_in_schema=False)
def serve_spa_or_static(full_path: str):
    """Serve compiled Vite static assets and SPA index.html fallback under a single HTTPS origin."""
    if full_path == "api" or full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail=f"API endpoint '/{full_path}' not found.")

    dist_dir = Path(settings.FRONTEND_DIST_DIR).resolve()
    index_file = dist_dir / "index.html"
    if not settings.SERVE_FRONTEND or not index_file.is_file():
        return {
            "service": settings.APP_NAME,
            "version": settings.APP_VERSION,
            "docs": "/docs",
            "health": "/api/health",
            "ui_note": "Run `npm run build` inside frontend/ to serve the React SPA from this origin.",
        }

    if full_path:
        candidate = (dist_dir / full_path).resolve()
        if candidate.is_relative_to(dist_dir) and candidate.is_file():
            cache_header = (
                {"Cache-Control": "public, max-age=31536000, immutable"}
                if full_path.startswith("assets/")
                else {"Cache-Control": "public, max-age=3600"}
            )
            return FileResponse(candidate, headers=cache_header)

    return FileResponse(index_file, headers={"Cache-Control": "no-cache"})
