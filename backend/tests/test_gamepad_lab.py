from tests.conftest import login_and_get_headers


def test_tc16_gamepad_certificate_grading_a_vs_fail(client):
    """TC-16: Gamepad Diagnostic Certificate calculates Grade A for healthy telemetry vs Grade FAIL for >10% drift."""
    ahmed = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")

    healthy = client.post(
        "/api/gamepad/certificates",
        json={
            "controller_name": "DualSense Midnight Black",
            "left_drift_pct": 1.4,
            "right_drift_pct": 1.8,
            "l2_max_pressure": 100.0,
            "r2_max_pressure": 100.0,
            "buttons_tested_count": 16,
            "total_buttons_count": 16,
            "polling_rate_hz": 120.0,
            "is_simulated": False,
        },
        headers=ahmed,
    )
    assert healthy.status_code == 201
    h_data = healthy.json()
    assert h_data["cert_code"].startswith("PG-CERT-")
    assert h_data["health_grade"] == "A"
    assert h_data["health_score"] >= 88

    faulty = client.post(
        "/api/gamepad/certificates",
        json={
            "controller_name": "DualSense Drifting Unit",
            "left_drift_pct": 2.0,
            "right_drift_pct": 14.8,
            "l2_max_pressure": 100.0,
            "r2_max_pressure": 68.0,
            "buttons_tested_count": 16,
            "total_buttons_count": 16,
            "polling_rate_hz": 60.0,
            "is_simulated": True,
        },
        headers=ahmed,
    )
    assert faulty.status_code == 201
    f_data = faulty.json()
    assert f_data["cert_code"].startswith("PG-CERT-")
    assert f_data["health_grade"] == "FAIL"


def test_tc17_public_certificate_verification_and_404(client):
    """TC-17: Public certificate endpoint returns report without login; nonexistent code returns 404."""
    ahmed = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")
    created = client.post(
        "/api/gamepad/certificates",
        json={
            "controller_name": "DualSense Edge",
            "left_drift_pct": 1.1,
            "right_drift_pct": 1.3,
            "l2_max_pressure": 100.0,
            "r2_max_pressure": 100.0,
            "buttons_tested_count": 16,
            "total_buttons_count": 16,
        },
        headers=ahmed,
    ).json()

    pub = client.get(f"/api/gamepad/certificates/{created['cert_code']}")
    assert pub.status_code == 200
    assert pub.json()["verification_hash"] == created["verification_hash"]

    missing = client.get("/api/gamepad/certificates/PG-CERT-DOESNOTEXIST")
    assert missing.status_code == 404


def test_tc18_linking_certificate_to_vault_appends_chained_event(client):
    """TC-18: Linking Gamepad Certificate to owned Vault device appends GAMEPAD_LINKED visible in public passport."""
    ahmed = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")
    reg = client.post(
        "/api/vault/register",
        json={
            "serial_number": "DS5-EG-LINK-9999",
            "device_type": "DualSense",
            "model_name": "DualSense Edge Pro",
        },
        headers=ahmed,
    )
    assert reg.status_code == 201

    cert_resp = client.post(
        "/api/gamepad/certificates",
        json={
            "controller_name": "DualSense Edge Pro",
            "left_drift_pct": 1.0,
            "right_drift_pct": 1.5,
            "l2_max_pressure": 100.0,
            "r2_max_pressure": 100.0,
            "buttons_tested_count": 16,
            "total_buttons_count": 16,
            "linked_serial_number": "DS5-EG-LINK-9999",
        },
        headers=ahmed,
    )
    assert cert_resp.status_code == 201
    cert_code = cert_resp.json()["cert_code"]

    passport = client.get("/api/vault/public/check/DS5-EG-LINK-9999")
    assert passport.status_code == 200
    p_data = passport.json()
    assert p_data["chain_verified"] is True
    assert any(ev["event_type"] == "GAMEPAD_LINKED" for ev in p_data["events"])
    assert any(c["cert_code"] == cert_code for c in p_data["linked_certificates"])
