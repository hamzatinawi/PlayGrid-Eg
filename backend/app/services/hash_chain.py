import hashlib
import json
from datetime import datetime, timezone
from typing import Any, Optional

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.models.vault import ConsoleVaultDevice, VaultEvent


def utc_iso_now() -> str:
    """Return a deterministic canonical UTC ISO-8601 timestamp string."""
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%fZ")


def canonical_payload(payload_dict: dict[str, Any]) -> str:
    """Serialize event payload deterministically for reproducible SHA-256 hashing."""
    return json.dumps(payload_dict, sort_keys=True, separators=(",", ":"))


def compute_block_hash(
    prev_hash: str,
    device_id: int,
    event_type: str,
    canonical_payload_str: str,
    event_timestamp_iso: str,
) -> str:
    """Compute SHA-256 digest binding previous block hash, device, type, payload, and timestamp."""
    preimage = f"{prev_hash}|{device_id}|{event_type}|{canonical_payload_str}|{event_timestamp_iso}"
    return hashlib.sha256(preimage.encode("utf-8")).hexdigest()


def append_vault_event(
    db: Session,
    *,
    device_id: int,
    actor_id: Optional[int],
    event_type: str,
    payload_dict: dict[str, Any],
    event_timestamp_iso: Optional[str] = None,
    commit: bool = True,
) -> VaultEvent:
    """Append a new cryptographically chained block to the global vault_events ledger."""
    last_block = db.query(VaultEvent).order_by(VaultEvent.id.desc()).first()
    prev_hash = last_block.current_hash if last_block else "GENESIS"
    ts_iso = event_timestamp_iso or utc_iso_now()
    payload_str = canonical_payload(payload_dict)
    current_hash = compute_block_hash(prev_hash, device_id, event_type, payload_str, ts_iso)

    block = VaultEvent(
        device_id=device_id,
        actor_id=actor_id,
        event_type=event_type,
        payload_json=payload_str,
        event_timestamp_iso=ts_iso,
        prev_hash=prev_hash,
        current_hash=current_hash,
    )
    db.add(block)
    if commit:
        db.commit()
        db.refresh(block)
    else:
        db.flush()
    return block


def verify_full_chain(db: Session) -> dict[str, Any]:
    """Walk the entire vault_events ledger in ID order and verify every link and SHA-256 digest."""
    events = db.query(VaultEvent).order_by(VaultEvent.id.asc()).all()
    device_serial_map = {
        d.id: d.serial_number for d in db.query(ConsoleVaultDevice.id, ConsoleVaultDevice.serial_number).all()
    }

    expected_prev_hash = "GENESIS"
    tampered_events: list[dict[str, Any]] = []
    blocks: list[dict[str, Any]] = []
    valid_count = 0

    for ev in events:
        recomputed = compute_block_hash(
            ev.prev_hash,
            ev.device_id,
            ev.event_type,
            ev.payload_json,
            ev.event_timestamp_iso,
        )
        link_ok = ev.prev_hash == expected_prev_hash
        hash_ok = recomputed == ev.current_hash
        block_ok = link_ok and hash_ok
        serial = device_serial_map.get(ev.device_id, f"DEVICE-{ev.device_id}")

        reason = None
        if not hash_ok and not link_ok:
            reason = "HASH_MISMATCH_AND_BROKEN_LINK"
        elif not hash_ok:
            reason = "PAYLOAD_OR_METADATA_TAMPERED"
        elif not link_ok:
            reason = "CHAIN_PREV_HASH_BROKEN"

        if block_ok:
            valid_count += 1
        else:
            tampered_events.append({
                "event_id": ev.id,
                "device_serial": serial,
                "event_type": ev.event_type,
                "reason": reason,
                "expected_hash": recomputed,
                "stored_hash": ev.current_hash,
                "expected_prev_hash": expected_prev_hash,
                "stored_prev_hash": ev.prev_hash,
            })

        blocks.append({
            "event_id": ev.id,
            "device_id": ev.device_id,
            "device_serial": serial,
            "event_type": ev.event_type,
            "event_timestamp_iso": ev.event_timestamp_iso,
            "prev_hash": ev.prev_hash,
            "expected_prev_hash": expected_prev_hash,
            "stored_hash": ev.current_hash,
            "recomputed_hash": recomputed,
            "is_valid": block_ok,
            "reason": reason,
            "payload_preview": ev.payload_json[:180],
        })

        # Advance expected_prev_hash using stored current_hash so downstream blocks stay linked
        # unless someone re-hashed a middle block without updating successors.
        expected_prev_hash = ev.current_hash

    total = len(events)
    return {
        "is_valid": len(tampered_events) == 0,
        "total_events_checked": total,
        "valid_events_count": valid_count,
        "broken_count": len(tampered_events),
        "tampered_events": tampered_events,
        "blocks": blocks,
    }


def simulate_raw_sql_tamper(db: Session, target_event_id: Optional[int] = None) -> VaultEvent:
    """Execute a raw SQL UPDATE corrupting a vault_events payload without updating its SHA-256 hash."""
    target = None
    if target_event_id is not None:
        target = db.query(VaultEvent).filter(VaultEvent.id == target_event_id).first()
    if target is None:
        target = (
            db.query(VaultEvent)
            .filter(VaultEvent.event_type == "REPORTED_STOLEN")
            .order_by(VaultEvent.id.desc())
            .first()
        )
    if target is None:
        target = db.query(VaultEvent).order_by(VaultEvent.id.desc()).first()
    if target is None:
        raise ValueError("No vault events exist in the ledger to tamper.")

    backup_payload = target.tamper_backup_payload if target.tamper_backup_payload is not None else target.payload_json
    try:
        parsed = json.loads(backup_payload)
    except json.JSONDecodeError:
        parsed = {"raw": backup_payload}

    parsed["tampered_status"] = "FORGED_CLEAN"
    parsed["tamper_note"] = "Unauthorized direct SQL injection bypassing application hash chain"
    forged_json = canonical_payload(parsed)

    db.execute(
        text(
            "UPDATE vault_events SET payload_json = :forged, tamper_backup_payload = :backup WHERE id = :ev_id"
        ),
        {"forged": forged_json, "backup": backup_payload, "ev_id": target.id},
    )
    db.commit()
    db.expire_all()
    return db.query(VaultEvent).filter(VaultEvent.id == target.id).first()


def restore_tampered_events(db: Session) -> int:
    """Restore any vault_events modified by the live tamper simulator back to their authentic payloads."""
    tampered_rows = (
        db.query(VaultEvent)
        .filter(VaultEvent.tamper_backup_payload.isnot(None))
        .all()
    )
    restored_count = len(tampered_rows)
    for row in tampered_rows:
        db.execute(
            text(
                "UPDATE vault_events SET payload_json = :orig, tamper_backup_payload = NULL WHERE id = :ev_id"
            ),
            {"orig": row.tamper_backup_payload, "ev_id": row.id},
        )
    db.commit()
    db.expire_all()
    return restored_count
