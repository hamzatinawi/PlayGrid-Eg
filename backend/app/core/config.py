from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or defaults."""

    APP_NAME: str = "PlayGrid EG v2 API"
    APP_VERSION: str = "2.0.0"
    DATABASE_URL: str = "sqlite:///./playgrid_v2.db"
    JWT_SECRET_KEY: str = "playgrid-eg-v2-enterprise-secret-key-change-in-prod-2026"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 720
    OTP_EXPIRE_MINUTES: int = 10
    CORS_ORIGINS: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ]

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
