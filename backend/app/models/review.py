from datetime import datetime, timezone
from typing import Annotated, Optional

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field
from pymongo import ASCENDING, IndexModel


class Review(Document):
    business_id: Annotated[PydanticObjectId, Indexed()]
    author_name: Optional[str] = None
    rating: int
    text: str
    source: str = "manual"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "reviews"
        indexes = [IndexModel([("business_id", ASCENDING)])]
