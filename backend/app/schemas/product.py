from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict, Field


class VaultBadgeSummary(BaseModel):
    """Live hardware provenance status fetched from Console Serial Vault."""

    serial_number: str
    status: str
    chain_verified: bool
    warranty_active: bool
    model_name: str


class GamepadBadgeSummary(BaseModel):
    """Live controller diagnostics telemetry fetched from Gamepad Lab."""

    cert_code: str
    health_grade: str
    health_score: int
    left_drift_pct: float
    right_drift_pct: float
    max_drift_pct: float


class ProductResponse(BaseModel):
    """Storefront catalog item response with Role 2 verification & rating metadata."""

    id: int
    title: str
    slug: str
    category: str
    platform: str
    genres_tags: str
    description: str
    price_egp: float
    stock_qty: int
    pegi_rating: str
    image_url: str
    is_featured: bool
    created_at: datetime
    condition: str = "NEW"
    condition_grade: str = "FACTORY_SEALED"
    warranty_months: int = 12
    linked_serial_number: Optional[str] = None
    linked_cert_code: Optional[str] = None
    arabic_keywords: str = ""
    inspection_summary: str = ""
    vault_badge: Optional[VaultBadgeSummary] = None
    gamepad_badge: Optional[GamepadBadgeSummary] = None
    avg_rating: float = 0.0
    review_count: int = 0

    model_config = ConfigDict(from_attributes=True)


class CatalogFacetsResponse(BaseModel):
    """Available storefront filter facets and EGP price bounds."""

    categories: list[str]
    platforms: list[str]
    pegi_ratings: list[str]
    conditions: list[str]
    genres: list[str]
    min_price_egp: float
    max_price_egp: float


class ComparisonRow(BaseModel):
    """Single comparable attribute row between two products."""

    attribute: str
    left_value: str
    right_value: str
    highlight: Optional[str] = None


class ProductCompareResponse(BaseModel):
    """Side-by-side 2-product specification comparison payload."""

    left: ProductResponse
    right: ProductResponse
    cheaper_product_id: Optional[int] = None
    higher_stock_product_id: Optional[int] = None
    rows: list[ComparisonRow]


class ReviewCreateRequest(BaseModel):
    """Customer product review submission payload."""

    rating: int = Field(..., ge=1, le=5)
    title: str = Field(..., min_length=3, max_length=140)
    comment: str = Field(..., min_length=5, max_length=1500)


class ReviewResponse(BaseModel):
    """Serialized product review with verified-purchase indicator."""

    id: int
    product_id: int
    user_id: int
    author_name: str
    rating: int
    title: str
    comment: str
    verified_purchase: bool
    created_at: datetime


class WishlistItemResponse(BaseModel):
    """Wishlist entry wrapping the enriched product card."""

    id: int
    product_id: int
    created_at: datetime
    product: ProductResponse
    # v2.1 — wishlist price-drop alerts
    price_at_add_egp: float = 0.0
    current_price_egp: float = 0.0
    price_drop_egp: float = 0.0
    price_drop_pct: float = 0.0
    has_price_drop: bool = False


class WishlistToggleResponse(BaseModel):
    """Response confirming wishlist add/remove mutation."""

    product_id: int
    in_wishlist: bool
    message: str
    details: Optional[dict[str, Any]] = None
