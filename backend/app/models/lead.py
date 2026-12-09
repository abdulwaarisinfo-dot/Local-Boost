from datetime import datetime, timezone
from typing import Optional

from beanie import Document
from pydantic import Field


class Lead(Document):
    name: str
    business_name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    city: Optional[str] = None
    category: Optional[str] = None
    message: Optional[str] = None
    consent: bool = True
    contacted: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "leads"
