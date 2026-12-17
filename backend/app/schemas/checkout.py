from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


PaymentMethod = Literal["COD", "INSTAPAY", "VODAFONE_CASH"]
OrderStatusType = Literal[
    "PLACED",
    "CONFIRMED",
    "PACKED",
    "DIAGNOSTIC_VERIFIED",
    "SHIPPED",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
    "RETURN_REQUESTED",
]


class CartItemAddRequest(BaseModel):
    product_id: int = Field(..., gt=0)
    quantity: int = Field(default=1, ge=1, le=99)


class CartBulkAddRequest(BaseModel):
    items: list[CartItemAddRequest] = Field(..., min_length=1, max_length=25)
    replace_existing: bool = False


class CartItemUpdateRequest(BaseModel):
    quantity: int = Field(..., ge=0, le=99)


class CartItemResponse(BaseModel):
    id: int
    product_id: int
    title: str
    slug: str
    category: str
    platform: str
    image_url: str
    unit_price_egp: float
    quantity: int
    stock_qty: int
    line_total_egp: float
    added_at: datetime

    model_config = ConfigDict(from_attributes=True)


class CartResponse(BaseModel):
    items: list[CartItemResponse] = []
    total_items: int = 0
    subtotal_egp: float = 0.0


class CouponValidateRequest(BaseModel):
    code: str = Field(..., min_length=2, max_length=40)
    subtotal_egp: Optional[float] = Field(default=None, ge=0.0)

    @field_validator("code")
    @classmethod
    def normalize_code(cls, value: str) -> str:
        return value.strip().upper()


class CouponValidateResponse(BaseModel):
    valid: bool = True
    code: str
    discount_type: str
    discount_value: float
    min_order_egp: float
    subtotal_egp: float
    discount_egp: float
    final_total_egp: float
    message: str


class ShippingSnapshot(BaseModel):
    full_name: str
    phone: str
    city: str
    shipping_address: str
    notes: str = ""


class OrderCreateRequest(BaseModel):
    payment_method: PaymentMethod = "COD"
    payment_reference: str = Field(default="", max_length=80)
    coupon_code: Optional[str] = Field(default=None, max_length=40)
    full_name: Optional[str] = Field(default=None, max_length=120)
    phone: Optional[str] = Field(default=None, max_length=32)
    city: Optional[str] = Field(default=None, max_length=80)
    shipping_address: Optional[str] = Field(default=None, max_length=500)
    notes: str = Field(default="", max_length=300)
    # v2.1 — apply an Instant Trade-In quote as checkout credit
    trade_in_quote_code: Optional[str] = Field(default=None, max_length=24)

    @field_validator("trade_in_quote_code")
    @classmethod
    def normalize_trade_in_code(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip().upper()
        return cleaned or None

    @field_validator("payment_method", mode="before")
    @classmethod
    def normalize_payment_method(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip().upper()
        return value

    @field_validator("coupon_code")
    @classmethod
    def normalize_coupon_code(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip().upper()
        return cleaned or None


class OrderItemResponse(BaseModel):
    id: int
    product_id: int
    product_title: str
    platform: str
    category: str
    image_url: str
    quantity: int
    unit_price_egp: float
    line_total_egp: float


class OrderStatusEventResponse(BaseModel):
    id: int
    order_id: int
    status: str
    note: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class OrderSummaryResponse(BaseModel):
    id: int
    order_number: str
    user_id: int
    coupon_id: Optional[int] = None
    coupon_code: Optional[str] = None
    subtotal_egp: float
    discount_egp: float
    total_egp: float
    payment_method: str
    payment_reference: str
    status: str
    shipping: ShippingSnapshot
    item_count: int
    created_at: datetime
    trade_in_quote_code: Optional[str] = None
    trade_in_credit_egp: float = 0.0


class TrackingStage(BaseModel):
    key: str
    label: str
    reached: bool
    current: bool
    reached_at: Optional[datetime] = None


class OrderDetailResponse(OrderSummaryResponse):
    items: list[OrderItemResponse] = []
    timeline: list[OrderStatusEventResponse] = []
    tracking: list[TrackingStage] = []


class InvoiceDataResponse(BaseModel):
    order_number: str
    issued_at: datetime
    customer_name: str
    customer_email: str
    shipping: ShippingSnapshot
    payment_method: str
    payment_reference: str
    status: str
    coupon_code: Optional[str] = None
    subtotal_egp: float
    discount_egp: float
    total_egp: float
    items: list[OrderItemResponse] = []
    verification_url: str
    trade_in_quote_code: Optional[str] = None
    trade_in_credit_egp: float = 0.0
