from typing import Optional

from pydantic import model_validator
from pydantic_settings import BaseSettings

_MIN_SECRET_LEN = 32


class Settings(BaseSettings):
    mongodb_uri: str = "mongodb://localhost:27017"
    database_name: str = "localboost"
    jwt_secret: str = "change-me-in-production-use-a-long-random-string"
    jwt_expiry_hours: int = 24
    environment: str = "development"
    cors_origins: str = "http://localhost:3000"
    app_base_url: str = "http://localhost:3000"
    # PUBLIC_BASE_URL is the externally reachable URL of the frontend used in
    # QR codes, review-link cards and all public-facing URLs.  When omitted it
    # falls back to APP_BASE_URL so existing deployments keep working.
    public_base_url: Optional[str] = None
    openai_api_key: Optional[str] = None
    openai_model: str = "gpt-4o-mini"
    daily_draft_limit: int = 30
    # Comma-separated emails that may access /admin/leads
    admin_emails: str = ""
    # Set to "1" to allow running the demo seed script
    allow_demo_seed: str = "0"

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}

    @model_validator(mode="after")
    def _require_strong_secret_in_production(self) -> "Settings":
        if self.environment == "production":
            if not self.jwt_secret or len(self.jwt_secret) < _MIN_SECRET_LEN:
                raise ValueError(
                    f"JWT_SECRET must be at least {_MIN_SECRET_LEN} characters "
                    "in production. Set a strong random value."
                )
        return self

    @property
    def effective_base_url(self) -> str:
        """Return PUBLIC_BASE_URL if set, else APP_BASE_URL."""
        return (self.public_base_url or self.app_base_url).rstrip("/")


settings = Settings()
