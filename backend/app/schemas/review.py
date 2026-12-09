from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, field_validator


class ReviewIn(BaseModel):
    author_name: Optional[str] = None
    rating: int
    text: str
    source: Literal["manual", "sample"] = "manual"

    @field_validator("rating")
    @classmethod
    def rating_range(cls, v: int) -> int:
        if v < 1 or v > 5:
            raise ValueError("Rating must be between 1 and 5")
        return v

    @field_validator("text")
    @classmethod
    def text_max_length(cls, v: str) -> str:
        if len(v) > 2000:
            raise ValueError("Review text must be 2000 characters or fewer")
        return v


class ReviewResponse(BaseModel):
    id: str
    business_id: str
    author_name: Optional[str]
    rating: int
    text: str
    source: str
    created_at: datetime


class DraftRequest(BaseModel):
    tone: Literal["friendly", "professional"]


class DraftResponse(BaseModel):
    id: str
    review_id: str
    business_id: str
    text: str
    tone: str
    status: str
    needs_owner_attention: bool
    model: str
    created_at: datetime
    updated_at: datetime


class DraftEditRequest(BaseModel):
    text: str
