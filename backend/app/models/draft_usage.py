from beanie import Document, PydanticObjectId
from pydantic import Field
from pymongo import ASCENDING, IndexModel
from typing import Annotated


class DraftUsage(Document):
    user_id: PydanticObjectId
    date: str  # UTC date string: "YYYY-MM-DD"
    generations: int = 0

    class Settings:
        name = "draft_usage"
        indexes = [
            IndexModel([("user_id", ASCENDING), ("date", ASCENDING)], unique=True),
        ]
