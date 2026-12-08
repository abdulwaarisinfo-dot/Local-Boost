import io

import qrcode
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import Response
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.auth_utils import get_current_user
from app.chips import SENTENCE_STARTERS, chips_for_category
from app.models.business import Business
from app.models.review_link import ReviewLink
from app.models.user import User
from app.schemas.review_link import (
    ChipItem,
    EventRequest,
    PublicReviewLinkResponse,
    ReviewLinkResponse,
    SentenceStarter,
)
from app.settings import settings

owner_router = APIRouter(tags=["review-links"])
public_router = APIRouter(prefix="/public/review-links", tags=["public"])

# Counter values are capped to prevent trivial inflation.
_MAX_COUNT = 9_999

# Per-IP rate limiter for public endpoints.
_limiter = Limiter(key_func=get_remote_address, default_limits=["200/hour"])

# Per-IP-and-slug key: prevents one IP spamming counts for a single link.
def _ip_slug_key(request: Request) -> str:
    slug = request.path_params.get("slug", "")
    return f"{get_remote_address(request)}:{slug}"


def _public_url(slug: str) -> str:
    return f"{settings.app_base_url}/r/{slug}"


def _to_response(rl: ReviewLink) -> ReviewLinkResponse:
    return ReviewLinkResponse(
        id=str(rl.id),
        business_id=str(rl.business_id),
        slug=rl.slug,
        click_count=rl.click_count,
        open_count=rl.open_count,
        copy_count=rl.copy_count,
        skip_count=rl.skip_count,
        whatsapp_count=rl.whatsapp_count,
        public_url=_public_url(rl.slug),
        created_at=rl.created_at,
    )


async def _get_owned_business(biz_id: str, user: User) -> Business:
    try:
        biz = await Business.get(biz_id)
    except Exception:
        raise HTTPException(status_code=404, detail="Not found")
    if biz is None or biz.owner_id != user.id:
        raise HTTPException(status_code=404, detail="Not found")
    return biz


# ── Owner endpoints ──────────────────────────────────────────────────────────

@owner_router.post("/businesses/{biz_id}/review-link", status_code=201)
async def create_review_link(
    biz_id: str, current_user: User = Depends(get_current_user)
) -> ReviewLinkResponse:
    biz = await _get_owned_business(biz_id, current_user)
    if not biz.google_review_url:
        raise HTTPException(
            status_code=400,
            detail="Add a Google Review URL to this business before generating a review link.",
        )
    existing = await ReviewLink.find_one(ReviewLink.business_id == biz.id)
    if existing:
        return _to_response(existing)
    rl = ReviewLink(business_id=biz.id)
    await rl.insert()
    return _to_response(rl)


@owner_router.get("/businesses/{biz_id}/review-link")
async def get_review_link(
    biz_id: str, current_user: User = Depends(get_current_user)
) -> ReviewLinkResponse:
    biz = await _get_owned_business(biz_id, current_user)
    rl = await ReviewLink.find_one(ReviewLink.business_id == biz.id)
    if rl is None:
        raise HTTPException(status_code=404, detail="No review link yet")
    return _to_response(rl)


@owner_router.get("/businesses/{biz_id}/review-link/qr.png")
async def get_qr(
    biz_id: str, current_user: User = Depends(get_current_user)
) -> Response:
    biz = await _get_owned_business(biz_id, current_user)
    rl = await ReviewLink.find_one(ReviewLink.business_id == biz.id)
    if rl is None:
        raise HTTPException(status_code=404, detail="No review link yet")
    url = _public_url(rl.slug)
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, box_size=10, border=4)
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return Response(content=buf.getvalue(), media_type="image/png")


# ── Public endpoints ─────────────────────────────────────────────────────────

@public_router.get("/{slug}")
@_limiter.limit("60/minute", key_func=get_remote_address)
async def public_get(request: Request, slug: str) -> PublicReviewLinkResponse:
    rl = await ReviewLink.find_one(ReviewLink.slug == slug)
    if rl is None:
        raise HTTPException(status_code=404, detail="Not found")
    biz = await Business.get(rl.business_id)
    if biz is None:
        raise HTTPException(status_code=404, detail="Not found")
    return PublicReviewLinkResponse(
        business_name=biz.name,
        city=biz.city,
        google_review_url=biz.google_review_url or "",
        chips=[ChipItem(**c) for c in chips_for_category(biz.category)],
        sentence_starters=[SentenceStarter(**s) for s in SENTENCE_STARTERS],
    )


@public_router.post("/{slug}/event", status_code=200)
@_limiter.limit("30/minute", key_func=_ip_slug_key)
async def public_event(
    request: Request, slug: str, body: EventRequest
) -> dict[str, str]:
    rl = await ReviewLink.find_one(ReviewLink.slug == slug)
    if rl is None:
        raise HTTPException(status_code=404, detail="Not found")
    field = f"{body.type}_count"
    collection = ReviewLink.get_motor_collection()
    await collection.update_one(
        {"_id": rl.id, field: {"$lt": _MAX_COUNT}},
        {"$inc": {field: 1}},
    )
    return {"status": "ok"}


@public_router.post("/{slug}/click", status_code=200)
@_limiter.limit("30/minute", key_func=_ip_slug_key)
async def public_click(request: Request, slug: str) -> dict[str, str]:
    """Legacy click counter; kept for backward compatibility."""
    rl = await ReviewLink.find_one(ReviewLink.slug == slug)
    if rl is None:
        raise HTTPException(status_code=404, detail="Not found")
    collection = ReviewLink.get_motor_collection()
    await collection.update_one(
        {"_id": rl.id, "click_count": {"$lt": _MAX_COUNT}},
        {"$inc": {"click_count": 1}},
    )
    return {"status": "ok"}
