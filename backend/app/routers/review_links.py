import io

import qrcode
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response

from app.auth_utils import get_current_user
from app.models.business import Business
from app.models.review_link import ReviewLink
from app.models.user import User
from app.schemas.review_link import PublicReviewLinkResponse, ReviewLinkResponse
from app.settings import settings

owner_router = APIRouter(tags=["review-links"])
public_router = APIRouter(prefix="/public/review-links", tags=["public"])


def _public_url(slug: str) -> str:
    return f"{settings.app_base_url}/r/{slug}"


def _to_response(rl: ReviewLink) -> ReviewLinkResponse:
    return ReviewLinkResponse(
        id=str(rl.id),
        business_id=str(rl.business_id),
        slug=rl.slug,
        click_count=rl.click_count,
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
    qr = qrcode.QRCode(box_size=10, border=4)
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return Response(content=buf.getvalue(), media_type="image/png")


# ── Public endpoints ──────────────────────────────────────────────────────────

@public_router.get("/{slug}")
async def public_get(slug: str) -> PublicReviewLinkResponse:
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
    )


@public_router.post("/{slug}/click", status_code=200)
async def public_click(slug: str) -> dict[str, str]:
    rl = await ReviewLink.find_one(ReviewLink.slug == slug)
    if rl is None:
        raise HTTPException(status_code=404, detail="Not found")
    rl.click_count += 1
    await rl.save()
    return {"status": "ok"}
