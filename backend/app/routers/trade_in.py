from typing import Optional

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app.core.audit import log_audit_event
from app.core.rbac import get_client_ip, get_current_user, get_optional_user
from app.database import get_db
from app.models.user import User
from app.schemas.trade_in import (
    TradeInCatalogResponse,
    TradeInEstimateRequest,
    TradeInQuoteResponse,
)
from app.services.tradein_service import (
    compute_tradein_estimate,
    get_tradein_catalog,
    get_tradein_quote,
    list_user_tradein_quotes,
)

router = APIRouter(prefix="/trade-in", tags=["Role 2 — Instant Trade-In Calculator"])


@router.get("/catalog", response_model=TradeInCatalogResponse)
def fetch_tradein_catalog():
    """Return supported Egyptian trade-in models, condition grades, and Gamepad Lab bonus tiers."""
    return get_tradein_catalog()


@router.post("/estimate", response_model=TradeInQuoteResponse, status_code=status.HTTP_201_CREATED)
def estimate_trade_in(
    payload: TradeInEstimateRequest,
    request: Request,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Calculate instant EGP trade-in valuation and optionally pull verified Gamepad Lab certificate bonus."""
    quote = compute_tradein_estimate(db, payload=payload, user=current_user)
    log_audit_event(
        db,
        actor_id=current_user.id if current_user else None,
        actor_email=current_user.email if current_user else "guest",
        actor_role=current_user.role if current_user else "public",
        action="TRADE_IN_QUOTED",
        entity_type="trade_in_quote",
        entity_id=quote.quote_code,
        details={
            "device_model": quote.device_model,
            "cert_code": payload.cert_code,
            "trade_in_value_egp": quote.trade_in_value_egp,
        },
        ip_address=get_client_ip(request),
    )
    return quote


@router.get("/my-quotes", response_model=list[TradeInQuoteResponse])
def fetch_my_tradein_quotes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List saved trade-in quotes for the authenticated customer."""
    return list_user_tradein_quotes(db, current_user.id)


@router.get("/quotes/{quote_code}", response_model=TradeInQuoteResponse)
def fetch_tradein_quote(quote_code: str, db: Session = Depends(get_db)):
    """Retrieve a persisted trade-in quote by quote_code."""
    return get_tradein_quote(db, quote_code)
