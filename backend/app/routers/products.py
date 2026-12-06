from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from sqlalchemy.orm import Session

from app.core.audit import log_audit_event
from app.core.rbac import get_client_ip, get_current_user
from app.database import get_db
from app.models.commerce import Product
from app.models.user import User
from app.schemas.product import (
    CatalogFacetsResponse,
    ProductCompareResponse,
    ProductResponse,
    ReviewCreateRequest,
    ReviewResponse,
)
from app.services.catalog_service import (
    compare_two_products,
    create_product_review,
    enrich_products,
    get_catalog_facets,
    list_product_reviews,
    search_and_filter_products,
)

router = APIRouter(prefix="/products", tags=["Role 2 — Storefront & Discovery"])


@router.get("", response_model=list[ProductResponse])
def list_products(
    response: Response,
    category: Optional[str] = Query(default=None),
    platform: Optional[str] = Query(default=None),
    condition: Optional[str] = Query(default=None, description="NEW or VERIFIED_PRE_OWNED"),
    pegi: Optional[str] = Query(default=None),
    genre: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    in_stock: Optional[bool] = Query(default=None),
    sort: str = Query(default="featured", description="featured | price_asc | price_desc | newest | rating"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=100, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """List gaming catalog products with bilingual search, multi-facet filtering, sorting, and trust badges."""
    items, total = search_and_filter_products(
        db,
        category=category,
        platform=platform,
        condition=condition,
        pegi=pegi,
        genre=genre,
        search=search,
        min_price=min_price,
        max_price=max_price,
        in_stock=in_stock,
        sort=sort,
        page=page,
        limit=limit,
    )
    response.headers["X-Total-Count"] = str(total)
    return items


@router.get("/facets", response_model=CatalogFacetsResponse)
def product_facets(db: Session = Depends(get_db)):
    """Return available catalog filter facets and EGP price bounds."""
    return get_catalog_facets(db)


@router.get("/compare", response_model=ProductCompareResponse)
def compare_products(
    left_id: int = Query(..., ge=1),
    right_id: int = Query(..., ge=1),
    db: Session = Depends(get_db),
):
    """Compare two catalog items side-by-side across price, platform, specs, and hardware provenance."""
    return compare_two_products(db, left_id=left_id, right_id=right_id)


@router.get("/{product_id}", response_model=ProductResponse)
def get_product(product_id: int, db: Session = Depends(get_db)):
    """Fetch a single product by ID with live Serial Vault & Gamepad Lab trust badges."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    return enrich_products(db, [product])[0]


@router.get("/{product_id}/reviews", response_model=list[ReviewResponse])
def get_product_reviews(product_id: int, db: Session = Depends(get_db)):
    """Fetch customer reviews for a specific catalog product."""
    return list_product_reviews(db, product_id)


@router.post("/{product_id}/reviews", response_model=ReviewResponse, status_code=status.HTTP_201_CREATED)
def post_product_review(
    product_id: int,
    payload: ReviewCreateRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Submit a customer review; automatically marks verified_purchase when backed by an order."""
    review = create_product_review(
        db,
        product_id=product_id,
        user=current_user,
        rating=payload.rating,
        title=payload.title,
        comment=payload.comment,
    )
    log_audit_event(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        action="PRODUCT_REVIEW_POSTED",
        entity_type="product",
        entity_id=str(product_id),
        details={"rating": payload.rating, "verified_purchase": review.verified_purchase},
        ip_address=get_client_ip(request),
    )
    return review
