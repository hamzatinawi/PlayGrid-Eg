import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.user import User
from app.models.vault import ConsoleVaultDevice, OwnershipTransferOTP


def generate_otp_code() -> str:
    """Generate a cryptographically secure 6-digit numeric OTP."""
    return str(secrets.randbelow(900000) + 100000)


def hash_otp(otp_code: str) -> str:
    """Hash OTP with SHA-256 so plaintext OTPs are never persisted at rest."""
    return hashlib.sha256(otp_code.strip().encode("utf-8")).hexdigest()


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def create_transfer_otp(
    db: Session,
    *,
    device: ConsoleVaultDevice,
    seller: User,
    buyer: User,
) -> tuple[OwnershipTransferOTP, str]:
    """Invalidate previous pending OTPs for the device and issue a fresh 6-digit OTP."""
    db.query(OwnershipTransferOTP).filter(
        OwnershipTransferOTP.device_id == device.id,
        OwnershipTransferOTP.is_used.is_(False),
    ).update({"is_used": True})

    plaintext_otp = generate_otp_code()
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=settings.OTP_EXPIRE_MINUTES)

    record = OwnershipTransferOTP(
        device_id=device.id,
        seller_id=seller.id,
        buyer_id=buyer.id,
        otp_hash=hash_otp(plaintext_otp),
        expires_at=expires_at,
        is_used=False,
        attempts=0,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    print(
        f"\n[PlayGrid EG Vault OTP] Serial={device.serial_number} | "
        f"Seller={seller.email} -> Buyer={buyer.email} | OTP={plaintext_otp} "
        f"(expires in {settings.OTP_EXPIRE_MINUTES}m)\n"
    )
    return record, plaintext_otp


def verify_and_consume_otp(
    db: Session,
    *,
    device: ConsoleVaultDevice,
    otp_code: str,
) -> OwnershipTransferOTP:
    """Validate an active OTP for the device, enforce expiry & attempt limits, and mark used."""
    record = (
        db.query(OwnershipTransferOTP)
        .filter(
            OwnershipTransferOTP.device_id == device.id,
            OwnershipTransferOTP.is_used.is_(False),
        )
        .order_by(OwnershipTransferOTP.id.desc())
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active ownership transfer OTP exists for this device.",
        )

    if _as_utc(record.expires_at) < datetime.now(timezone.utc):
        record.is_used = True
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ownership transfer OTP has expired. Please initiate a new transfer.",
        )

    if record.attempts >= 5:
        record.is_used = True
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum OTP verification attempts exceeded. Transfer locked.",
        )

    if hash_otp(otp_code) != record.otp_hash:
        record.attempts += 1
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid OTP verification code.",
        )

    record.is_used = True
    db.commit()
    db.refresh(record)
    return record
