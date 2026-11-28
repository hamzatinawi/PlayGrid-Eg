from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class SquadBundleItemInput(BaseModel):
    """Product and quantity selected for a Squad Bundle."""

    product_id: int = Field(..., ge=1)
    quantity: int = Field(default=1, ge=1, le=10)


class SquadBundleItemSummary(BaseModel):
    """Hydrated line item stored in a Squad Bundle."""

    product_id: int
    title: str
    category: str
    platform: str
    unit_price_egp: float
    quantity: int
    line_total_egp: float


class SquadBundlePreviewRequest(BaseModel):
    """Stateless squad split-cost calculation request."""

    squad_size: int = Field(..., ge=2, le=4)
    items: list[SquadBundleItemInput] = Field(..., min_length=1)


class SquadBundlePreviewResponse(BaseModel):
    """Tiered squad discount and exact per-player EGP share breakdown."""

    squad_size: int
    discount_pct: float
    subtotal_egp: float
    discount_egp: float
    total_egp: float
    per_player_egp: float
    items: list[SquadBundleItemSummary]


class SquadBundleCreateRequest(BaseModel):
    """Request to create and persist a shareable Squad Bundle."""

    title: str = Field(..., min_length=3, max_length=140)
    host_name: str = Field(default="Squad Captain", min_length=2, max_length=120)
    squad_size: int = Field(..., ge=2, le=4)
    items: list[SquadBundleItemInput] = Field(..., min_length=1)


class SquadSlotClaimRequest(BaseModel):
    """Payload to claim an open friend slot inside a Squad Bundle."""

    claimer_name: str = Field(..., min_length=2, max_length=120)


class SquadBundleSlotResponse(BaseModel):
    """Serialized slot state inside a Squad Bundle."""

    id: int
    slot_number: int
    claimer_name: str
    share_egp: float
    status: str
    claimed_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class SquadBundleResponse(BaseModel):
    """Full persistent Squad Bundle with share_code, items, math breakdown, and live slots."""

    id: int
    share_code: str
    title: str
    host_name: str
    squad_size: int
    discount_pct: float
    subtotal_egp: float
    discount_egp: float
    total_egp: float
    per_player_egp: float
    status: str
    claimed_slots_count: int
    items: list[SquadBundleItemSummary]
    slots: list[SquadBundleSlotResponse]
    created_at: datetime
