"""Role 3 — Persistent Shopping Cart Router.

Exposes `/api/cart` endpoints (plus `/api/cart/items` aliases matching docs/API_CONTRACT.md).
All mutations validate requested quantities against `Product.stock_qty` and return the
recomputed `CartResponse` so frontend state stays synchronized in one round-trip.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.rbac import get_current_user
from app.database import get_db
from app.models.commerce import CartItem, Product
from app.models.user import User
from app.schemas.checkout import CartBulkAddRequest, CartItemAddRequest, CartItemUpdateRequest, CartResponse
from app.services.checkout_service import build_cart_response

router = APIRouter(prefix="/cart", tags=["Shopping Cart"])


def _add_or_increment_cart_item(
    payload: CartItemAddRequest,
    current_user: User,
    db: Session,
) -> CartResponse:
    product = db.query(Product).filter(Product.id == payload.product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product #{payload.product_id} was not found.",
        )
    if product.stock_qty <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"'{product.title}' is currently out of stock.",
        )

    existing = (
        db.query(CartItem)
        .filter(CartItem.user_id == current_user.id, CartItem.product_id == product.id)
        .first()
    )
    if existing:
        new_qty = existing.quantity + payload.quantity
        if new_qty > product.stock_qty:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Requested quantity ({new_qty}) exceeds available stock ({product.stock_qty}) "
                    f"for '{product.title}'."
                ),
            )
        existing.quantity = new_qty
    else:
        if payload.quantity > product.stock_qty:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Requested quantity ({payload.quantity}) exceeds available stock ({product.stock_qty}) "
                    f"for '{product.title}'."
                ),
            )
        db.add(
            CartItem(
                user_id=current_user.id,
                product_id=product.id,
                quantity=payload.quantity,
            )
        )

    db.commit()
    return build_cart_response(db, current_user.id)


def _update_cart_item_qty(
    item_id: int,
    payload: CartItemUpdateRequest,
    current_user: User,
    db: Session,
) -> CartResponse:
    cart_item = (
        db.query(CartItem)
        .filter(CartItem.id == item_id, CartItem.user_id == current_user.id)
        .first()
    )
    if not cart_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Cart item #{item_id} was not found.",
        )

    if payload.quantity == 0:
        db.delete(cart_item)
        db.commit()
        return build_cart_response(db, current_user.id)

    product = db.query(Product).filter(Product.id == cart_item.product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Associated product no longer exists.",
        )
    if payload.quantity > product.stock_qty:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Requested quantity ({payload.quantity}) exceeds available stock ({product.stock_qty}) "
                f"for '{product.title}'."
            ),
        )

    cart_item.quantity = payload.quantity
    db.commit()
    return build_cart_response(db, current_user.id)


def _delete_cart_item(item_id: int, current_user: User, db: Session) -> CartResponse:
    cart_item = (
        db.query(CartItem)
        .filter(CartItem.id == item_id, CartItem.user_id == current_user.id)
        .first()
    )
    if not cart_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Cart item #{item_id} was not found.",
        )

    db.delete(cart_item)
    db.commit()
    return build_cart_response(db, current_user.id)


@router.get("", response_model=CartResponse)
def get_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return the authenticated user's persistent shopping cart."""
    return build_cart_response(db, current_user.id)


@router.post("", response_model=CartResponse, status_code=status.HTTP_201_CREATED)
@router.post("/items", response_model=CartResponse, status_code=status.HTTP_201_CREATED, include_in_schema=False)
def add_to_cart(
    payload: CartItemAddRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add a product to the authenticated user's cart with stock validation."""
    return _add_or_increment_cart_item(payload, current_user, db)


@router.post("/bulk", response_model=CartResponse, status_code=status.HTTP_201_CREATED)
def bulk_add_to_cart(
    payload: CartBulkAddRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """One-tap add an entire Rig/Setup or Squad Bundle to the customer's persistent cart."""
    if payload.replace_existing:
        db.query(CartItem).filter(CartItem.user_id == current_user.id).delete(synchronize_session=False)
        db.flush()

    for item in payload.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if not product or product.stock_qty <= 0:
            continue
        existing = (
            db.query(CartItem)
            .filter(CartItem.user_id == current_user.id, CartItem.product_id == product.id)
            .first()
        )
        if existing:
            existing.quantity = min(product.stock_qty, existing.quantity + item.quantity)
        else:
            db.add(
                CartItem(
                    user_id=current_user.id,
                    product_id=product.id,
                    quantity=min(product.stock_qty, item.quantity),
                )
            )
    db.commit()
    return build_cart_response(db, current_user.id)


@router.patch("/{item_id}", response_model=CartResponse)
@router.patch("/items/{item_id}", response_model=CartResponse, include_in_schema=False)
def update_cart_item(
    item_id: int,
    payload: CartItemUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update quantity of a cart item (or remove if quantity=0) with stock validation."""
    return _update_cart_item_qty(item_id, payload, current_user, db)


@router.delete("/{item_id}", response_model=CartResponse)
@router.delete("/items/{item_id}", response_model=CartResponse, include_in_schema=False)
def remove_cart_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Remove an item from the authenticated user's cart."""
    return _delete_cart_item(item_id, current_user, db)


@router.delete("", response_model=CartResponse)
def clear_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Remove all items from the authenticated user's cart."""
    db.query(CartItem).filter(CartItem.user_id == current_user.id).delete(synchronize_session=False)
    db.commit()
    return build_cart_response(db, current_user.id)
