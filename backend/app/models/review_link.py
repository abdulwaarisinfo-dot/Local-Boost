from datetime import datetime, timezone
from typing import Annotated, List, Optional

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field
from pymongo import ASCENDING, IndexModel


class ReviewLink(Document):
    business_id: Annotated[PydanticObjectId, Indexed(unique=True)]
    slug: Annotated[str, Indexed(unique=True)]
    # Every slug this link has ever used. Retained forever: old slugs still
    # redirect here and are globally reserved — no other business can claim them.
    old_slugs: List[str] = Field(default_factory=list)
    # Lifetime rename counter. Enforced at most MAX_RENAMES in the router.
    rename_count: int = 0
    # UTC timestamp of the last successful slug change. Used to enforce cooldown.
    last_renamed_at: Optional[datetime] = None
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
            # Multikey index on old_slugs for fast redirect lookup.
            # Not unique: a document with an empty list contributes nothing to
            # the index, and multiple empty-list documents must be allowed.
            IndexModel([("old_slugs", ASCENDING)]),
        ]
