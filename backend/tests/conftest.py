import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.core.security import hash_password

# Speed up isolated test fixtures while still exercising real $2b$ bcrypt hashing.
settings.BCRYPT_ROUNDS = 4
from app.database import Base, get_db
from app.main import app
from app.models.user import User


@pytest.fixture()
def test_db_session(tmp_path):
    """Create a fresh isolated SQLite database for every test function."""
    db_file = tmp_path / "test_playgrid.db"
    engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    import app.models  # noqa: F401
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    try:
        # Seed baseline RBAC accounts for every test
        users = [
            User(
                full_name="Tariq Super Admin",
                email="admin@playgrid.eg",
                password_hash=hash_password("Admin@123"),
                role="super_admin",
                city="Cairo",
            ),
            User(
                full_name="Salma Inventory",
                email="inventory@playgrid.eg",
                password_hash=hash_password("Inv@123"),
                role="inventory_manager",
                city="Cairo",
            ),
            User(
                full_name="Ahmed Customer",
                email="ahmed@playgrid.eg",
                password_hash=hash_password("Gamer@123"),
                role="customer",
                city="Cairo",
            ),
            User(
                full_name="Omar Customer",
                email="omar@playgrid.eg",
                password_hash=hash_password("Gamer@123"),
                role="customer",
                city="Giza",
            ),
        ]
        db.add_all(users)
        db.commit()
        yield db
    finally:
        db.close()
        engine.dispose()


@pytest.fixture()
def client(test_db_session):
    """Return a FastAPI TestClient wired to the isolated test DB session."""

    def _override_get_db():
        try:
            yield test_db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def login_and_get_headers(client: TestClient, email: str, password: str) -> dict[str, str]:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
