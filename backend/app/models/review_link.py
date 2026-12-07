import secrets
from datetime import datetime, timezone

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field
from pymongo import ASCENDING, IndexModel
from typing import Annotated


def _slug() -> str:
    return secrets.token_urlsafe(10)


class ReviewLink(Document):
    business_id: Annotated[PydanticObjectId, Indexed(unique=True)]
    slug: Annotated[str, Indexed(unique=True)] = Field(default_factory=_slug)
    click_count: int = 0
    open_count: int = 0
    copy_count: int = 0
    skip_count: int = 0
    whatsapp_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "review_links"
        indexes = [
            IndexModel([("business_id", ASCENDING)], unique=True),
            IndexModel([("slug", ASCENDING)], unique=True),
        ]
