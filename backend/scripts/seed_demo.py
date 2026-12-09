"""
Demo data seeder.

Run only when ALLOW_DEMO_SEED=1:
    ALLOW_DEMO_SEED=1 MONGODB_URI=mongodb://localhost:27017 python scripts/seed_demo.py

Creates:
  - A demo user (demo@localboost.example) with a random password stored nowhere.
  - A business "Demo Business (Demo Data)" owned by that user.
  - A review link with slug "demo" for that business.
  - Four sample reviews clearly marked as demo data.

Safe to run repeatedly — idempotent.  Will never touch real user data.
"""

import asyncio
import os
import secrets
import sys

REQUIRED_ENV = "ALLOW_DEMO_SEED"


def _check_allowed() -> None:
    if os.environ.get(REQUIRED_ENV) != "1":
        print(f"Set {REQUIRED_ENV}=1 to run this script.  Exiting.")
        sys.exit(1)


DEMO_EMAIL = "demo@localboost.example"
DEMO_BIZ_NAME = "Demo Business (Demo Data)"
DEMO_SLUG = "demo"

SAMPLE_REVIEWS = [
    {"author_name": "Demo Customer A (sample)", "rating": 5, "text": "Great service, very friendly staff!"},
    {"author_name": "Demo Customer B (sample)", "rating": 4, "text": "Good food, would visit again."},
    {"author_name": "Demo Customer C (sample)", "rating": 5, "text": "Amazing experience from start to finish."},
    {"author_name": "Demo Customer D (sample)", "rating": 3, "text": "Decent, but room for improvement."},
]


async def seed() -> None:
    from motor.motor_asyncio import AsyncIOMotorClient

    from app.auth_utils import hash_password
    from app.database import init_db
    from app.models.business import Business
    from app.models.review import Review
    from app.models.review_link import ReviewLink
    from app.models.user import User
    from app.settings import settings

    client: AsyncIOMotorClient = AsyncIOMotorClient(settings.mongodb_uri)
    await init_db(client, settings.database_name)

    # Idempotent: skip if demo user already exists
    existing = await User.find_one(User.email == DEMO_EMAIL)
    if existing:
        print(f"Demo user {DEMO_EMAIL} already exists.  Skipping.")
        client.close()
        return

    # Create demo user with a random password (never stored or returned)
    pw_hash = hash_password(secrets.token_hex(32))
    user = User(email=DEMO_EMAIL, password_hash=pw_hash)
    await user.insert()

    # Create demo business
    biz = Business(
        owner_id=user.id,
        name=DEMO_BIZ_NAME,
        category="restaurant",
        address="1 Demo Street",
        city="Dublin",
        country="Ireland",
        phone="+353-1-000-0000",
        service_area="Dublin",
        google_review_url="https://search.google.com/local/writereview?placeid=demo",
    )
    await biz.insert()

    # Create review link with known slug "demo"
    existing_link = await ReviewLink.find_one(ReviewLink.slug == DEMO_SLUG)
    if not existing_link:
        link = ReviewLink(
            owner_id=user.id,
            business_id=biz.id,
            slug=DEMO_SLUG,
        )
        await link.insert()

    # Add sample reviews
    for rev_data in SAMPLE_REVIEWS:
        review = Review(
            owner_id=user.id,
            business_id=biz.id,
            author_name=rev_data["author_name"],
            rating=rev_data["rating"],
            text=rev_data["text"],
            source="sample",
        )
        await review.insert()

    print(f"Demo data seeded.  Review page: /r/{DEMO_SLUG}")
    client.close()


if __name__ == "__main__":
    _check_allowed()
    asyncio.run(seed())
