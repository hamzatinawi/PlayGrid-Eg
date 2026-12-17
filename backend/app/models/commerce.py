from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class Product(Base):
    """Storefront catalog item (Role 2: Storefront & Discovery, seeded for team integration)."""

    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(160), nullable=False, index=True)
    slug = Column(String(180), unique=True, index=True, nullable=False)
    category = Column(String(60), nullable=False, index=True)
    platform = Column(String(40), nullable=False, index=True)
    genres_tags = Column(String(255), default="", nullable=False)
    description = Column(Text, nullable=False)
    price_egp = Column(Float, nullable=False)
    stock_qty = Column(Integer, default=10, nullable=False)
    pegi_rating = Column(String(16), default="12+", nullable=False)
    image_url = Column(String(255), default="", nullable=False)
    is_featured = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class Wishlist(Base):
    """Customer product wishlist (Role 2: Storefront & Discovery)."""

    __tablename__ = "wishlists"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    # v2.1 — price snapshot powering wishlist price-drop alerts
    price_at_add_egp = Column(Float, nullable=True)


class Review(Base):
    """Verified product review (Role 2: Storefront & Discovery)."""

    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    rating = Column(Integer, nullable=False)
    title = Column(String(140), nullable=False)
    comment = Column(Text, nullable=False)
    verified_purchase = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class CartItem(Base):
    """Persistent customer shopping cart item (Role 3: Checkout & Orders)."""

    __tablename__ = "cart_items"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    quantity = Column(Integer, default=1, nullable=False)
    added_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class Coupon(Base):
    """Promotional discount coupon (Role 3: Checkout & Orders)."""

    __tablename__ = "coupons"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(40), unique=True, index=True, nullable=False)
    discount_type = Column(String(20), nullable=False)
    discount_value = Column(Float, nullable=False)
    min_order_egp = Column(Float, default=0.0, nullable=False)
    max_uses = Column(Integer, default=100, nullable=False)
    used_count = Column(Integer, default=0, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=True)


class Order(Base):
    """Customer order record supporting COD, InstaPay, and Vodafone Cash simulation (Role 3)."""

    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    order_number = Column(String(40), unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    coupon_id = Column(Integer, ForeignKey("coupons.id"), nullable=True)
    subtotal_egp = Column(Float, nullable=False)
    discount_egp = Column(Float, default=0.0, nullable=False)
    total_egp = Column(Float, nullable=False)
    payment_method = Column(String(60), default="COD", nullable=False)  # COD | INSTAPAY | VODAFONE_CASH
    payment_reference = Column(String(80), default="", nullable=False)
    status = Column(String(32), default="PLACED", nullable=False, index=True)
    shipping_snapshot_json = Column(Text, default="{}", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    # v2.1 — Instant Trade-In credit applied at checkout (linked TradeInQuote.quote_code)
    trade_in_quote_code = Column(String(24), nullable=True, index=True)
    trade_in_credit_egp = Column(Float, default=0.0, nullable=True)

    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    timeline = relationship("OrderStatusEvent", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    """Line item belonging to a customer order (Role 3: Checkout & Orders)."""

    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    quantity = Column(Integer, nullable=False)
    unit_price_egp = Column(Float, nullable=False)

    order = relationship("Order", back_populates="items")


class OrderStatusEvent(Base):
    """Step-by-step order timeline event (Role 3: Checkout & Orders)."""

    __tablename__ = "order_status_history"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False, index=True)
    status = Column(String(32), nullable=False)  # PLACED | CONFIRMED | PACKED | SHIPPED | DELIVERED | RETURN_REQUESTED
    note = Column(String(255), default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    order = relationship("Order", back_populates="timeline")


class ReturnRequest(Base):
    """Customer order return & refund workflow record (Role 4: Admin BI & Orders/Returns)."""

    __tablename__ = "return_requests"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    reason = Column(Text, nullable=False)
    status = Column(String(32), default="PENDING", nullable=False)  # PENDING | APPROVED | REJECTED | REFUNDED
    admin_notes = Column(Text, default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class SearchGap(Base):
    """Zero-result search query tracker for Admin BI demand radar (Role 4: Admin BI & Analytics)."""

    __tablename__ = "search_gaps"

    id = Column(Integer, primary_key=True, index=True)
    query_text = Column(String(160), unique=True, index=True, nullable=False)
    search_count = Column(Integer, default=1, nullable=False)
    last_searched_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class RecommendationLog(Base):
    """AI/content-based game recommendation telemetry (Role 4: Admin BI & Recommendations)."""

    __tablename__ = "recommendation_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    query_text = Column(Text, nullable=False)
    extracted_budget_egp = Column(Integer, nullable=True)
    recommended_product_ids = Column(Text, default="[]", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
