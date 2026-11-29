from app.models.user import AuditLog, User
from tests.conftest import login_and_get_headers


def test_tc01_register_bcrypt_hashing(client, test_db_session):
    """TC-01: User registration succeeds with bcrypt password hashing (stored hash != plaintext)."""
    resp = client.post(
        "/api/auth/register",
        json={
            "full_name": "Karim Hassan",
            "email": "karim@playgrid.eg",
            "password": "MySecurePassword!9",
            "city": "Cairo",
        },
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["user"]["email"] == "karim@playgrid.eg"
    assert data["user"]["role"] == "customer"
    assert data["access_token"]

    stored = test_db_session.query(User).filter(User.email == "karim@playgrid.eg").first()
    assert stored is not None
    assert stored.password_hash != "MySecurePassword!9"
    assert stored.password_hash.startswith("$2b$")


def test_tc02_login_valid_and_invalid_audit(client, test_db_session):
    """TC-02: Valid login returns JWT; invalid password returns 401 and logs failed audit entry."""
    ok = client.post("/api/auth/login", json={"email": "ahmed@playgrid.eg", "password": "Gamer@123"})
    assert ok.status_code == 200
    assert ok.json()["access_token"]

    bad = client.post("/api/auth/login", json={"email": "ahmed@playgrid.eg", "password": "WrongPassword"})
    assert bad.status_code == 401

    failed_audit = (
        test_db_session.query(AuditLog)
        .filter(AuditLog.action == "USER_LOGIN_FAILED", AuditLog.actor_email == "ahmed@playgrid.eg")
        .first()
    )
    assert failed_audit is not None


def test_tc03_me_rejects_missing_or_malformed_jwt(client):
    """TC-03: Protected /api/auth/me rejects missing or malformed JWT with 401."""
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer not.a.jwt"}).status_code == 401


def test_tc04_rbac_customer_blocked_from_admin_endpoints(client):
    """TC-04: Customer is blocked (403) from /api/audit-logs and /api/vault/admin/verify-integrity."""
    headers = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")
    r1 = client.get("/api/audit-logs", headers=headers)
    r2 = client.get("/api/vault/admin/verify-integrity", headers=headers)
    assert r1.status_code == 403
    assert r2.status_code == 403


def test_tc05_rbac_inventory_vs_super_admin(client):
    """TC-05: Inventory Manager blocked (403) from integrity verifier, while Super Admin succeeds (200)."""
    inv_headers = login_and_get_headers(client, "inventory@playgrid.eg", "Inv@123")
    admin_headers = login_and_get_headers(client, "admin@playgrid.eg", "Admin@123")

    assert client.get("/api/vault/admin/verify-integrity", headers=inv_headers).status_code == 403
    ok = client.get("/api/vault/admin/verify-integrity", headers=admin_headers)
    assert ok.status_code == 200
    assert ok.json()["is_valid"] is True


def test_tc06_audit_trail_records_mutations_and_csv_export(client):
    """TC-06: Audit Trail records sensitive mutations and supports CSV export (text/csv)."""
    ahmed_headers = login_and_get_headers(client, "ahmed@playgrid.eg", "Gamer@123")
    client.post(
        "/api/vault/register",
        json={
            "serial_number": "PS5-EG-TC06-0001",
            "device_type": "PS5",
            "model_name": "PlayStation 5 Slim",
        },
        headers=ahmed_headers,
    )

    admin_headers = login_and_get_headers(client, "admin@playgrid.eg", "Admin@123")
    logs_resp = client.get("/api/audit-logs?action=VAULT_DEVICE_REGISTERED", headers=admin_headers)
    assert logs_resp.status_code == 200
    assert logs_resp.json()["total"] >= 1

    csv_resp = client.get("/api/audit-logs/export", headers=admin_headers)
    assert csv_resp.status_code == 200
    assert "text/csv" in csv_resp.headers["content-type"]
    assert "VAULT_DEVICE_REGISTERED" in csv_resp.text
