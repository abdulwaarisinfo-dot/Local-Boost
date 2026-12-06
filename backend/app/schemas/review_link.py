from datetime import datetime

from pydantic import BaseModel


class ReviewLinkResponse(BaseModel):
    id: str
    business_id: str
    slug: str
    click_count: int
    public_url: str
    created_at: datetime


class PublicReviewLinkResponse(BaseModel):
    business_name: str
    city: str
    google_review_url: str
