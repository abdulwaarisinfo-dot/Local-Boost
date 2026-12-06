from typing import Optional

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    mongodb_uri: str = "mongodb://localhost:27017"
    database_name: str = "localboost"
    jwt_secret: str = "change-me-in-production-use-a-long-random-string"
    jwt_expiry_hours: int = 24
    environment: str = "development"
    cors_origins: str = "http://localhost:3000"
    app_base_url: str = "http://localhost:3000"
    openai_api_key: Optional[str] = None
    openai_model: str = "gpt-4o-mini"
    daily_draft_limit: int = 30

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
