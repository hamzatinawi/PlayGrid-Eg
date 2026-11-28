from typing import Optional

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app.core.audit import log_audit_event
from app.core.rbac import get_client_ip, get_optional_user
from app.database import get_db
from app.models.user import User
from app.schemas.squad_bundles import (
    SquadBundleCreateRequest,
    SquadBundlePreviewRequest,
    SquadBundlePreviewResponse,
    SquadBundleResponse,
    SquadSlotClaimRequest,
)
from app.services.squad_service import (
    calculate_squad_totals,
    claim_squad_slot,
    create_squad_bundle,
    get_squad_bundle_by_code,
    list_squad_bundles,
)

router = APIRouter(prefix="/squad-bundles", tags=["Role 2 — Squad Split-Cost Bundles"])


@router.get("", response_model=list[SquadBundleResponse])
def get_recent_squad_bundles(db: Session = Depends(get_db)):
    """List recent active Squad Split-Cost Bundles."""
    return list_squad_bundles(db)


@router.post("/preview", response_model=SquadBundlePreviewResponse)
def preview_squad_bundle(payload: SquadBundlePreviewRequest, db: Session = Depends(get_db)):
    """Preview tiered squad discount (2=8%, 3=12%, 4=15%) and per-player EGP split."""
    return calculate_squad_totals(db, payload.items, payload.squad_size)


@router.post("", response_model=SquadBundleResponse, status_code=status.HTTP_201_CREATED)
def create_new_squad_bundle(
    payload: SquadBundleCreateRequest,
    request: Request,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Create a persistent shareable Squad Bundle with a unique invite code."""
    bundle = create_squad_bundle(db, payload=payload, host_user=current_user)
    log_audit_event(
        db,
        actor_id=current_user.id if current_user else None,
        actor_email=current_user.email if current_user else "guest",
        actor_role=current_user.role if current_user else "public",
        action="SQUAD_BUNDLE_CREATED",
        entity_type="squad_bundle",
        entity_id=bundle.share_code,
        details={"squad_size": bundle.squad_size, "total_egp": bundle.total_egp},
        ip_address=get_client_ip(request),
    )
    return bundle


@router.get("/{share_code}", response_model=SquadBundleResponse)
def fetch_squad_bundle(share_code: str, db: Session = Depends(get_db)):
    """Retrieve a persistent Squad Bundle and live slot claim status by share_code."""
    return get_squad_bundle_by_code(db, share_code)


@router.post("/{share_code}/slots/{slot_number}/claim", response_model=SquadBundleResponse)
def claim_bundle_slot(
    share_code: str,
    slot_number: int,
    payload: SquadSlotClaimRequest,
    request: Request,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Claim an open player slot on a shared Squad Bundle link."""
    updated = claim_squad_slot(
        db,
        share_code=share_code,
        slot_number=slot_number,
        claimer_name=payload.claimer_name,
        user=current_user,
    )
    log_audit_event(
        db,
        actor_id=current_user.id if current_user else None,
        actor_email=current_user.email if current_user else "guest",
        actor_role=current_user.role if current_user else "public",
        action="SQUAD_SLOT_CLAIMED",
        entity_type="squad_bundle",
        entity_id=updated.share_code,
        details={"slot_number": slot_number, "claimer": payload.claimer_name},
        ip_address=get_client_ip(request),
    )
    return updated
