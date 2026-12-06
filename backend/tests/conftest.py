import os
import uuid

os.environ.setdefault("DATABASE_NAME", "localboost_test")
os.environ.setdefault("JWT_SECRET", "test-secret-key-for-pytest-only")

USE_REAL_MONGO = "MONGODB_URI" in os.environ

if not USE_REAL_MONGO:
    from mongomock_motor import AsyncMongoMockClient
    from unittest.mock import patch

import pytest
from starlette.testclient import TestClient

from app.main import app


@pytest.fixture()
def client() -> TestClient:
    if USE_REAL_MONGO:
        with TestClient(app) as c:
            yield c
    else:
        with patch("app.main.AsyncIOMotorClient", AsyncMongoMockClient):
            with TestClient(app) as c:
                yield c


def unique_email() -> str:
    return f"user_{uuid.uuid4().hex[:8]}@test.com"
