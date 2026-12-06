from datetime import datetime
from typing import List, Optional
from urllib.parse import urlparse

from pydantic import BaseModel, field_validator

_ALLOWED_REVIEW_HOSTS = {
    "google.com",
    "www.google.com",
    "search.google.com",
    "g.page",
    "maps.app.goo.gl",
}


class BusinessIn(BaseModel):
    name: str
    category: str
    address: str
    city: str
    country: str
    phone: str
    website: Optional[str] = None
    google_maps_url: Optional[str] = None
    google_review_url: Optional[str] = None
    services: List[str] = []
    service_area: str

    @field_validator("google_review_url")
    @classmethod
    def review_url_must_be_google_https(cls, v: Optional[str]) -> Optional[str]:
        if not v:
            return None
        parsed = urlparse(v)
        if parsed.scheme != "https":
            raise ValueError("google_review_url must use https://")
        if parsed.netloc not in _ALLOWED_REVIEW_HOSTS:
            allowed = ", ".join(sorted(_ALLOWED_REVIEW_HOSTS))
            raise ValueError(
                f"google_review_url host must be one of: {allowed}"
            )
        return v


class BusinessResponse(BaseModel):
    id: str
    owner_id: str
    name: str
    category: str
    address: str
    city: str
    country: str
    phone: str
    website: Optional[str]
    google_maps_url: Optional[str]
    google_review_url: Optional[str]
    services: List[str]
    service_area: str
    created_at: datetime
    updated_at: datetime
