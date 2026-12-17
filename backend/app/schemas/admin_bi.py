from typing import Optional

from pydantic import BaseModel, Field, field_validator

from app.services.admin_bi_service import ORDER_STATUSES, RETURN_STATUSES


class OrderStatusUpdate(BaseModel):
    status: str
    note: str = Field(default="", max_length=255)

    @field_validator("status")
    @classmethod
    def _valid_status(cls, v: str) -> str:
        v = v.strip().upper()
        if v not in ORDER_STATUSES:
            raise ValueError(f"status must be one of {ORDER_STATUSES}")
        return v


class ReturnStatusUpdate(BaseModel):
    status: str
    admin_notes: str = Field(default="", max_length=2000)

    @field_validator("status")
    @classmethod
    def _valid_status(cls, v: str) -> str:
        v = v.strip().upper()
        if v not in RETURN_STATUSES:
            raise ValueError(f"status must be one of {RETURN_STATUSES}")
        return v


class RecommendationRequest(BaseModel):
    query: str = Field(min_length=1, max_length=500)
    budget_egp: Optional[int] = Field(default=None, ge=0, le=500_000)
    platform: Optional[str] = Field(default=None, max_length=10)
    genres: Optional[list[str]] = Field(default=None, max_length=10)
    limit: int = Field(default=6, ge=1, le=20)


TRADEIN_ADMIN_STATUSES = ["QUOTED", "PENDING_INSPECTION", "APPROVED", "REJECTED"]


class AdminProductUpdate(BaseModel):
    price_egp: Optional[float] = Field(default=None, gt=0, le=500_000)
    stock_qty: Optional[int] = Field(default=None, ge=0, le=10_000)
    is_featured: Optional[bool] = None


class TradeInReviewUpdate(BaseModel):
    status: str
    admin_notes: str = Field(default="", max_length=1000)

    @field_validator("status")
    @classmethod
    def _valid_tradein_status(cls, v: str) -> str:
        v = v.strip().upper()
        if v not in TRADEIN_ADMIN_STATUSES:
            raise ValueError(f"status must be one of {TRADEIN_ADMIN_STATUSES}")
        return v


class CopilotSetupRequest(BaseModel):
    budget_egp: int = Field(default=10000, ge=500, le=500_000)
    play_style: str = Field(default="competitive_sports", max_length=80)
    owned_gear: list[str] = Field(default_factory=list, max_length=10)
    players: int = Field(default=2, ge=1, le=4)
    platform: str = Field(default="PS5", max_length=12)
    query: str = Field(default="", max_length=400)
