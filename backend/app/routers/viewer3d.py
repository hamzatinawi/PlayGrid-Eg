from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.viewer3d import Product3DShowcaseResponse
from app.services.viewer3d_service import build_product_3d_showcase

router = APIRouter(prefix="/products", tags=["Role 2 — 3D Product Showcase"])


@router.get("/{product_id}/3d-showcase", response_model=Product3DShowcaseResponse)
def get_product_3d_showcase(product_id: int, db: Session = Depends(get_db)):
    """Return procedural 3D viewer preset, camera presets, and live-backed inspection hotspots."""
    return build_product_3d_showcase(db, product_id)
