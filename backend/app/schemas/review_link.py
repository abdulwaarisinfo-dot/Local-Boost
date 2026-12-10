from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel


class ReviewLinkResponse(BaseModel):
    id: str
    business_id: str
    slug: str
    click_count: int
    open_count: int
    copy_count: int
    skip_count: int
    whatsapp_count: int
    public_url: str
    created_at: datetime


class SlugUpdateRequest(BaseModel):
    slug: str


class SlugAvailability(BaseModel):
    available: bool
    reason: Optional[str] = None  # "reserved" | "taken" | "invalid_format"


class ChipItem(BaseModel):
    id: str
    en: str
    ur: str


class SentenceStarter(BaseModel):
    en: str
    ur: str


class PublicReviewLinkResponse(BaseModel):
    business_name: str
    city: str
    google_review_url: str
    chips: list[ChipItem]
    sentence_starters: list[SentenceStarter]


class EventRequest(BaseModel):
    type: Literal["open", "copy", "skip", "whatsapp"]
