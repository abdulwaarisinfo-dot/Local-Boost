from beanie import init_beanie
from motor.motor_asyncio import AsyncIOMotorClient

from app.models.business import Business
from app.models.draft_usage import DraftUsage
from app.models.lead import Lead
from app.models.reply_draft import ReplyDraft
from app.models.review import Review
from app.models.review_link import ReviewLink
from app.models.user import User


async def init_db(client: AsyncIOMotorClient, db_name: str) -> None:
    await init_beanie(
        database=client[db_name],
        document_models=[User, Business, ReviewLink, Review, ReplyDraft, DraftUsage, Lead],
    )
