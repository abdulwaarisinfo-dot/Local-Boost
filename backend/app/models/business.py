from datetime import datetime, timezone
from typing import List, Optional

from beanie import Document, PydanticObjectId
from pydantic import Field
from pymongo import ASCENDING, IndexModel


class Business(Document):
    owner_id: PydanticObjectId
    name: str
    category: str
    address: str
    city: str
    country: str
    phone: str
    website: Optional[str] = None
    google_maps_url: Optional[str] = None
    google_review_url: Optional[str] = None
    services: List[str] = Field(default_factory=list)
    service_area: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "businesses"
        indexes = [IndexModel([("owner_id", ASCENDING)])]
