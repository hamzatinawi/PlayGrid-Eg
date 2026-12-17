from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app.core.audit import log_audit_event
from app.core.rbac import get_client_ip, get_current_user
from app.database import get_db
from app.models.user import User
from app.schemas.product import WishlistItemResponse, WishlistToggleResponse
from app.services.catalog_service import add_to_wishlist, get_user_wishlist, remove_from_wishlist

router = APIRouter(prefix="/wishlist", tags=["Role 2 — Storefront Wishlist"])


@router.get("", response_model=list[WishlistItemResponse])
def list_wishlist(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return all products saved in the authenticated user's wishlist."""
    return get_user_wishlist(db, current_user.id)


@router.get("/alerts", response_model=list[WishlistItemResponse])
def list_price_drop_alerts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return only wishlist items whose current price is below the price when they were saved."""
    return [item for item in get_user_wishlist(db, current_user.id) if item["has_price_drop"]]


@router.post("/{product_id}", response_model=WishlistToggleResponse, status_code=status.HTTP_201_CREATED)
def save_wishlist_item(
    product_id: int,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Save a product to the authenticated user's wishlist."""
    in_wishlist, msg = add_to_wishlist(db, current_user.id, product_id)
    log_audit_event(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        action="WISHLIST_ADDED",
        entity_type="product",
        entity_id=str(product_id),
        ip_address=get_client_ip(request),
    )
    return WishlistToggleResponse(product_id=product_id, in_wishlist=in_wishlist, message=msg)


@router.delete("/{product_id}", response_model=WishlistToggleResponse)
def delete_wishlist_item(
    product_id: int,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Remove a product from the authenticated user's wishlist."""
    in_wishlist, msg = remove_from_wishlist(db, current_user.id, product_id)
    log_audit_event(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        action="WISHLIST_REMOVED",
        entity_type="product",
        entity_id=str(product_id),
        ip_address=get_client_ip(request),
    )
    return WishlistToggleResponse(product_id=product_id, in_wishlist=in_wishlist, message=msg)
