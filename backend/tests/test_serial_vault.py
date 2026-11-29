from datetime import datetime, timedelta, timezone
from sqlalchemy import text

from app.models.vault import OwnershipTransferOTP
from tests.conftest import login_and_get_headers


def _register_ps5(client, headers, serial="PS5-EG-TEST-1001"):
    return client.post(
        "/api/vault/register",
        json={
            "serial_number": serial,
            "device_type": "PS5",
            "model_name": "PlayStation 5 Disc Edition",
            "purchase_date": "2025-05-01",
            "warranty_expiry": "2027-05-01",
        },
        headers=headers,
    )


def test_tc07_register_console_creates_genesis_sha256_event(client):
    """TC-07: Serial Vault registers console and creates valid genesis/chained SHA-256 REGISTERED event."""
    headers = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")
    resp = _register_ps5(client, headers, "ps5-eg-test-1001")
    assert resp.status_code == 201
    body = resp.json()
    assert body["serial_number"] == "PS5-EG-TEST-1001"
    assert len(body["events"]) == 1
    assert body["events"][0]["prev_hash"] == "GENESIS"
    assert body["events"][0]["event_type"] == "REGISTERED"
    assert len(body["events"][0]["current_hash"]) == 64


def test_tc08_duplicate_serial_rejected(client):
    """TC-08: Duplicate serial number registration is rejected (409)."""
    headers = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")
    assert _register_ps5(client, headers, "PS5-EG-DUP-2002").status_code == 201
    dup = _register_ps5(client, headers, "PS5-EG-DUP-2002")
    assert dup.status_code == 409


def test_tc09_public_serial_checker_masks_privacy_and_confirms_chain(client):
    """TC-09: Public Serial Checker works without authentication and masks owner privacy."""
    headers = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")
    _register_ps5(client, headers, "PS5-EG-PUB-3003")

    pub = client.get("/api/vault/public/check/PS5-EG-PUB-3003")
    assert pub.status_code == 200
    data = pub.json()
    assert data["found"] is True
    assert data["status"] == "CLEAN"
    assert data["owner_masked"] == "ah***@playgrid.eg"
    assert "ahmed@playgrid.eg" not in str(data)
    assert data["chain_verified"] is True


def test_tc10_report_stolen_updates_status_and_blocks_transfer(client):
    """TC-10: Reporting console stolen updates status to FLAGGED_STOLEN and blocks OTP transfer."""
    headers = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")
    _register_ps5(client, headers, "PS5-EG-STL-4004")

    stolen = client.post(
        "/api/vault/PS5-EG-STL-4004/report-stolen",
        json={"incident_notes": "Stolen from car trunk", "police_report_ref": "EG-2025-88"},
        headers=headers,
    )
    assert stolen.status_code == 200
    assert stolen.json()["status"] == "FLAGGED_STOLEN"
    assert len(stolen.json()["events"]) == 2

    blocked_transfer = client.post(
        "/api/vault/PS5-EG-STL-4004/transfer/initiate",
        json={"buyer_email": "omar@playgrid.eg"},
        headers=headers,
    )
    assert blocked_transfer.status_code == 400


def test_tc11_recover_stolen_console_restores_clean(client):
    """TC-11: Recovering a stolen console restores status to CLEAN and appends RECOVERED event."""
    headers = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")
    _register_ps5(client, headers, "PS5-EG-REC-5005")
    client.post(
        "/api/vault/PS5-EG-REC-5005/report-stolen",
        json={"incident_notes": "Missing after event"},
        headers=headers,
    )
    rec = client.post(
        "/api/vault/PS5-EG-REC-5005/recover",
        json={"resolution_notes": "Returned by venue security"},
        headers=headers,
    )
    assert rec.status_code == 200
    assert rec.json()["status"] == "CLEAN"
    assert rec.json()["events"][-1]["event_type"] == "RECOVERED"


def test_tc12_otp_ownership_transfer_happy_path(client):
    """TC-12: OTP Ownership Transfer transfers ownership to buyer and appends OWNERSHIP_TRANSFERRED."""
    ahmed = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")
    omar = login_and_get_headers(client, "omar@playgrid.eg", "Gamer@123")
    _register_ps5(client, ahmed, "PS5-EG-XFER-6006")

    init = client.post(
        "/api/vault/PS5-EG-XFER-6006/transfer/initiate",
        json={"buyer_email": "omar@playgrid.eg"},
        headers=ahmed,
    )
    assert init.status_code == 200
    otp = init.json()["demo_otp"]
    assert len(otp) == 6

    conf = client.post(
        "/api/vault/PS5-EG-XFER-6006/transfer/confirm",
        json={"otp_code": otp},
        headers=omar,
    )
    assert conf.status_code == 200
    assert conf.json()["events"][-1]["event_type"] == "OWNERSHIP_TRANSFERRED"

    omar_devices = client.get("/api/vault/my-devices", headers=omar).json()
    assert any(d["serial_number"] == "PS5-EG-XFER-6006" for d in omar_devices)


def test_tc13_otp_transfer_security_wrong_reused_expired(client, test_db_session):
    """TC-13: Wrong OTP fails (400), reused OTP fails, expired OTP fails."""
    ahmed = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")
    _register_ps5(client, ahmed, "PS5-EG-OTPSEC-7007")

    init = client.post(
        "/api/vault/PS5-EG-OTPSEC-7007/transfer/initiate",
        json={"buyer_email": "omar@playgrid.eg"},
        headers=ahmed,
    )
    otp = init.json()["demo_otp"]

    # Wrong OTP
    wrong = client.post(
        "/api/vault/PS5-EG-OTPSEC-7007/transfer/confirm",
        json={"otp_code": "000000"},
        headers=ahmed,
    )
    assert wrong.status_code == 400

    # Valid OTP succeeds once
    ok = client.post(
        "/api/vault/PS5-EG-OTPSEC-7007/transfer/confirm",
        json={"otp_code": otp},
        headers=ahmed,
    )
    assert ok.status_code == 200

    # Reused OTP fails
    reused = client.post(
        "/api/vault/PS5-EG-OTPSEC-7007/transfer/confirm",
        json={"otp_code": otp},
        headers=ahmed,
    )
    assert reused.status_code == 400

    # Expired OTP fails
    omar = login_and_get_headers(client, "omar@playgrid.eg", "Gamer@123")
    init2 = client.post(
        "/api/vault/PS5-EG-OTPSEC-7007/transfer/initiate",
        json={"buyer_email": "ahmed@playgrid.eg"},
        headers=omar,
    )
    otp2 = init2.json()["demo_otp"]
    otp_row = test_db_session.query(OwnershipTransferOTP).order_by(OwnershipTransferOTP.id.desc()).first()
    otp_row.expires_at = datetime.now(timezone.utc) - timedelta(minutes=5)
    test_db_session.commit()

    expired = client.post(
        "/api/vault/PS5-EG-OTPSEC-7007/transfer/confirm",
        json={"otp_code": otp2},
        headers=omar,
    )
    assert expired.status_code == 400


def test_tc14_cryptographic_tamper_detection_via_raw_sql(client, test_db_session):
    """TC-14: Direct raw SQL UPDATE corrupting vault_events is detected by verify-integrity with exact event_id."""
    ahmed = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")
    admin = login_and_get_headers(client, "admin@playgrid.eg", "Admin@123")
    reg = _register_ps5(client, ahmed, "PS5-EG-TAMPER-8008").json()
    ev_id = reg["events"][0]["id"]

    clean_check = client.get("/api/vault/admin/verify-integrity", headers=admin).json()
    assert clean_check["is_valid"] is True

    test_db_session.execute(
        text("UPDATE vault_events SET payload_json = :evil WHERE id = :id"),
        {"evil": '{"status":"FORGED_CLEAN"}', "id": ev_id},
    )
    test_db_session.commit()
    test_db_session.expire_all()

    tamper_check = client.get("/api/vault/admin/verify-integrity", headers=admin).json()
    assert tamper_check["is_valid"] is False
    assert tamper_check["broken_count"] >= 1
    assert tamper_check["tampered_events"][0]["event_id"] == ev_id
    assert tamper_check["tampered_events"][0]["expected_hash"] != tamper_check["tampered_events"][0]["stored_hash"]


def test_tc15_live_demo_tamper_and_restore_endpoints(client):
    """TC-15: Live Demo Tamper & Restore endpoints simulate tampering and cleanly restore is_valid == True."""
    ahmed = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")
    admin = login_and_get_headers(client, "admin@playgrid.eg", "Admin@123")
    _register_ps5(client, ahmed, "PS5-EG-DEMO-9009")

    t_resp = client.post("/api/vault/admin/demo-tamper", json={}, headers=admin)
    assert t_resp.status_code == 200

    broken = client.get("/api/vault/admin/verify-integrity", headers=admin).json()
    assert broken["is_valid"] is False

    r_resp = client.post("/api/vault/admin/demo-restore", headers=admin)
    assert r_resp.status_code == 200
    assert r_resp.json()["restored_count"] >= 1

    restored = client.get("/api/vault/admin/verify-integrity", headers=admin).json()
    assert restored["is_valid"] is True
