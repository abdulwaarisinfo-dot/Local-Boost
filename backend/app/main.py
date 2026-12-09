from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from motor.motor_asyncio import AsyncIOMotorClient
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.database import init_db
from app.limiter import limiter
from app.routers import auth, businesses
from app.routers.leads import router as leads_router
from app.routers.review_links import owner_router, public_router
from app.routers.reviews import router as reviews_router
from app.settings import settings


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    client: AsyncIOMotorClient = AsyncIOMotorClient(settings.mongodb_uri)
    app.state.mongo_client = client
    await init_db(client, settings.database_name)
    yield
    client.close()


app = FastAPI(title="Local Boost API", lifespan=lifespan)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",")],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(businesses.router)
app.include_router(owner_router)
app.include_router(public_router)
app.include_router(reviews_router)
app.include_router(leads_router)


@app.get("/health")
async def health(request: Request) -> dict[str, str]:
    try:
        await request.app.state.mongo_client.admin.command("ping")
        db_status = "connected"
    except Exception:
        db_status = "unreachable"
    return {"status": "ok", "db": db_status}
