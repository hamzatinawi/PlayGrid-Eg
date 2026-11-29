from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.commerce import Product
from app.schemas.product import ProductResponse

# NOTE FOR ROLE 2 (Storefront & Discovery):
# Expand this router with price-range, PEGI, genre filtering, sorting, 2-product comparison (/compare),
# search-gap logging, wishlists, and verified reviews without modifying Role 1 routers.
router = APIRouter(prefix="/products", tags=["Storefront Catalog (Preview Stub)"])


@router.get("", response_model=list[ProductResponse])
def list_products(
    category: Optional[str] = Query(default=None),
    platform: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    """List seeded gaming catalog products."""
    query = db.query(Product)
    if category:
        query = query.filter(Product.category.ilike(category.strip()))
    if platform:
        query = query.filter(Product.platform.ilike(platform.strip()))
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Product.title.ilike(term),
                Product.genres_tags.ilike(term),
                Product.description.ilike(term),
            )
        )
    return query.order_by(Product.id.asc()).all()


@router.get("/{product_id}", response_model=ProductResponse)
def get_product(product_id: int, db: Session = Depends(get_db)):
    """Fetch a single product by ID."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    return product
