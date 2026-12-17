from pathlib import Path
from typing import Any

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
REPO_ROOT = BACKEND_DIR.parent
DEFAULT_SQLITE_URL = f"sqlite:///{(BACKEND_DIR / 'playgrid_v2.db').as_posix()}"


def normalize_database_url(raw: str) -> str:
    """Normalize cloud-provider Postgres URLs to the installed SQLAlchemy driver.

    Render / Railway / Heroku / Neon hand out ``postgres://`` or ``postgresql://`` URLs;
    SQLAlchemy 2.x needs an explicit driver, so we map both to ``postgresql+psycopg://``.
    """
    url = (raw or "").strip()
    if not url:
        return DEFAULT_SQLITE_URL
    if url.startswith("postgres://"):
        url = "postgresql+psycopg://" + url[len("postgres://"):]
    elif url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


class Settings(BaseSettings):
    """Application settings loaded from environment variables (12-factor) or safe local defaults."""

    APP_NAME: str = "PlayGrid EG v2 API"
    APP_VERSION: str = "2.1.0"
    ENVIRONMENT: str = "development"  # development | production | test

    # SQLite locally; any Postgres URL in production (Render/Railway/Neon/Supabase).
    DATABASE_URL: str = DEFAULT_SQLITE_URL

    JWT_SECRET_KEY: str = "playgrid-eg-v2-enterprise-secret-key-change-in-prod-2026"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 720
    OTP_EXPIRE_MINUTES: int = 10
    BCRYPT_ROUNDS: int = 12

    # Startup behaviour: create schema, add missing columns, seed demo data idempotently.
    AUTO_SEED: bool = True
    # Exposes 1-click demo personas (/api/auth/demo-login) for evaluators. Disable for real customers.
    DEMO_MODE: bool = True

    # Single-origin hosting: FastAPI serves the compiled Vite SPA when this folder exists.
    SERVE_FRONTEND: bool = True
    FRONTEND_DIST_DIR: str = str(REPO_ROOT / "frontend" / "dist")

    CORS_ORIGINS: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ]
    # Optional regex for preview deployments, e.g. r"https://.*\.vercel\.app"
    CORS_ORIGIN_REGEX: str = r"https?://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?|https://.*\.(vercel\.app|onrender\.com|up\.railway\.app)"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def _normalize_db_url(cls, value: Any) -> str:
        return normalize_database_url(str(value or ""))

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def _split_origins(cls, value: Any) -> Any:
        # Allow `CORS_ORIGINS=https://a.com,https://b.com` in addition to JSON lists.
        if isinstance(value, str) and not value.strip().startswith("["):
            return [v.strip() for v in value.split(",") if v.strip()]
        return value

    @property
    def is_sqlite(self) -> bool:
        return self.DATABASE_URL.startswith("sqlite")


settings = Settings()
