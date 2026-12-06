from datetime import datetime, timezone
from typing import Annotated, Literal

from beanie import Document, Indexed, PydanticObjectId
from pydantic import Field
from pymongo import ASCENDING, IndexModel


class ReplyDraft(Document):
    review_id: Annotated[PydanticObjectId, Indexed()]
    business_id: PydanticObjectId
    text: str
    tone: Literal["friendly", "professional"]
    status: Literal["draft", "approved"] = "draft"
    needs_owner_attention: bool = False
    model: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "reply_drafts"
        indexes = [IndexModel([("review_id", ASCENDING)])]
