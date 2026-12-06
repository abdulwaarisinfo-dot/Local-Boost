"""
Integration test: insert a document and read it back via the real Motor client.
Only runs when MONGODB_URI is set (CI service container or local MongoDB).
Skipped automatically when MONGODB_URI is absent (developer without MongoDB).
"""
import asyncio
import os

import pytest
from motor.motor_asyncio import AsyncIOMotorClient

from app.settings import settings

pytestmark = pytest.mark.skipif(
    "MONGODB_URI" not in os.environ,
    reason="Requires real MongoDB — set MONGODB_URI to run this test",
)


def test_insert_and_read_document() -> None:
    async def _run() -> None:
        client: AsyncIOMotorClient = AsyncIOMotorClient(settings.mongodb_uri)
        collection = client[settings.database_name]["_tmp_probe"]
        inserted_id = None
        try:
            result = await collection.insert_one({"probe": "milestone_0"})
            inserted_id = result.inserted_id

            doc = await collection.find_one({"_id": inserted_id})
            assert doc is not None, "Document not found after insert"
            assert doc["probe"] == "milestone_0"
        finally:
            if inserted_id is not None:
                await collection.delete_one({"_id": inserted_id})
                remaining = await collection.count_documents({"_id": inserted_id})
                assert remaining == 0, "Cleanup failed — document still present"
            client.close()

    asyncio.run(_run())
