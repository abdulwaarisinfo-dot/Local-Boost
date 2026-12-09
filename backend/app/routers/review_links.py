import io
import re
import unicodedata
from datetime import datetime, timedelta, timezone

import qrcode
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import Response
from pymongo.errors import DuplicateKeyError as _DuplicateKeyError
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
    SlugAvailability,
    SlugUpdateRequest,
)
from app.settings import settings

owner_router = APIRouter(tags=["review-links"])
public_router = APIRouter(prefix="/public/review-links", tags=["public"])

_MAX_COUNT = 9_999
_limiter = Limiter(key_func=get_remote_address, default_limits=["200/hour"])

# Slug must start and end with an alphanumeric character; interior may contain
# hyphens.  Max 63 chars (DNS label limit).
_SLUG_RE = re.compile(r"^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$")

# Words that must not be used as slugs (they conflict with app routes or are
# misleading).
RESERVED_SLUGS: frozenset[str] = frozenset(
    {
        "api", "admin", "dashboard", "login", "logout", "register",
        "settings", "businesses", "review", "reviews", "r", "public",
        "static", "health", "docs", "help", "about", "contact",
        "terms", "privacy", "robots", "sitemap", "www", "mail",
        "support", "billing", "account", "auth", "oauth", "new",
        "edit", "delete",
    }
)

# A business may rename its slug at most this many times over its lifetime.
MAX_RENAMES: int = 5

# Minimum time between consecutive slug changes.
RENAME_COOLDOWN: timedelta = timedelta(hours=1)


def slugify(text: str) -> str:
    """Convert arbitrary text to a URL-safe slug.

    - Normalises Unicode to ASCII (strips diacritics).
    - Lowercases.
    - Replaces any run of non-alphanumeric characters with a single hyphen.
    - Strips leading / trailing hyphens.
    - Truncates to 50 chars so collision suffixes (-2 … -99) stay under 63.
    """
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    text = text.lower()
    text = re.sub(r"[^a-z0-9]+", "-", text)
    text = text.strip("-")
    return (text[:50] or "review")


async def _unique_slug(base: str) -> str:
    """Return base slug if free, else base-2, base-3, …

    Checks both the active slug field and old_slugs so that a retired slug
    is never handed to a new business as "free".
    """
    if base in RESERVED_SLUGS:
        base = f"{base}-biz"
    if not await ReviewLink.find_one({"$or": [{"slug": base}, {"old_slugs": base}]}):
        return base
    i = 2
    while True:
        candidate = f"{base}-{i}"
        if not await ReviewLink.find_one({"$or": [{"slug": candidate}, {"old_slugs": candidate}]}):
            return candidate
        i += 1


def _public_url(slug: str) -> str:
    return f"{settings.effective_base_url}/r/{slug}"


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


def _ip_slug_key(request: Request) -> str:
    slug = request.path_params.get("slug", "")
    return f"{get_remote_address(request)}:{slug}"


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
    base = slugify(biz.name)
    # Retry up to 5 times in case a concurrent insert wins the unique-index race.
    for _attempt in range(5):
        slug = await _unique_slug(base)
        try:
            rl = ReviewLink(business_id=biz.id, slug=slug)
            await rl.insert()
            return _to_response(rl)
        except _DuplicateKeyError:
            continue
    raise HTTPException(status_code=503, detail="Could not reserve a unique slug; please retry.")


@owner_router.get("/businesses/{biz_id}/review-link")
async def get_review_link(
    biz_id: str, current_user: User = Depends(get_current_user)
) -> ReviewLinkResponse:
    biz = await _get_owned_business(biz_id, current_user)
    rl = await ReviewLink.find_one(ReviewLink.business_id == biz.id)
    if rl is None:
        raise HTTPException(status_code=404, detail="No review link yet")
    return _to_response(rl)


@owner_router.patch("/businesses/{biz_id}/review-link")
async def update_review_link_slug(
    biz_id: str,
    body: SlugUpdateRequest,
    current_user: User = Depends(get_current_user),
) -> ReviewLinkResponse:
    biz = await _get_owned_business(biz_id, current_user)
    rl = await ReviewLink.find_one(ReviewLink.business_id == biz.id)
    if rl is None:
        raise HTTPException(status_code=404, detail="No review link yet")

    new_slug = body.slug.lower().strip()

    if not _SLUG_RE.match(new_slug):
        raise HTTPException(status_code=422, detail="Invalid slug format")

    if new_slug in RESERVED_SLUGS:
        raise HTTPException(status_code=409, detail="Slug is reserved")

    # No-op: changing to the same active slug costs nothing.
    if rl.slug == new_slug:
        return _to_response(rl)

    # Lifetime rename limit: each business may rename at most MAX_RENAMES times.
    if rl.rename_count >= MAX_RENAMES:
        raise HTTPException(
            status_code=409,
            detail=(
                f"This link has been renamed {MAX_RENAMES} times; "
                "no further changes are permitted."
            ),
        )

    # Cooldown: at most one rename per RENAME_COOLDOWN window.
    if rl.last_renamed_at is not None:
        last = rl.last_renamed_at
        if last.tzinfo is None:
            last = last.replace(tzinfo=timezone.utc)
        elapsed = datetime.now(timezone.utc) - last
        if elapsed < RENAME_COOLDOWN:
            wait_minutes = max(1, int((RENAME_COOLDOWN - elapsed).total_seconds() / 60))
            raise HTTPException(
                status_code=429,
                detail=(
                    f"Slug was changed recently. "
                    f"Please wait {wait_minutes} minute(s) before changing again."
                ),
            )

    # Another business's current slug.
    conflict = await ReviewLink.find_one(ReviewLink.slug == new_slug)
    if conflict and conflict.id != rl.id:
        raise HTTPException(status_code=409, detail="Slug is already taken")

    # Another business's retired slug — it still redirects there forever.
    conflict_old = await ReviewLink.find_one({"old_slugs": new_slug})
    if conflict_old and conflict_old.id != rl.id:
        raise HTTPException(status_code=409, detail="Slug was previously used by another business")

    # Retire the current slug so old QR codes keep working forever.
    if rl.slug not in rl.old_slugs:
        rl.old_slugs.append(rl.slug)

    # Switching back to a previous slug: remove it from the history list since
    # it is becoming the active slug again.
    if new_slug in rl.old_slugs:
        rl.old_slugs.remove(new_slug)

    rl.slug = new_slug
    rl.rename_count += 1
    rl.last_renamed_at = datetime.now(timezone.utc)
    try:
        await rl.save()
    except _DuplicateKeyError:
        raise HTTPException(status_code=409, detail="Slug is already taken")
    return _to_response(rl)


@owner_router.get("/businesses/{biz_id}/review-link/slug/check")
@_limiter.limit("60/minute", key_func=get_remote_address)
async def check_slug_availability(
    request: Request,
    biz_id: str,
    slug: str = Query(..., description="Proposed slug to check"),
    current_user: User = Depends(get_current_user),
) -> SlugAvailability:
    biz = await _get_owned_business(biz_id, current_user)
    candidate = slug.lower().strip()

    if not _SLUG_RE.match(candidate):
        return SlugAvailability(available=False, reason="invalid_format")

    if candidate in RESERVED_SLUGS:
        return SlugAvailability(available=False, reason="reserved")

    own_rl = await ReviewLink.find_one(ReviewLink.business_id == biz.id)

    # Already the owner's current slug — still available to them.
    if own_rl and own_rl.slug == candidate:
        return SlugAvailability(available=True)

    conflict = await ReviewLink.find_one(ReviewLink.slug == candidate)
    if conflict and (own_rl is None or conflict.id != own_rl.id):
        return SlugAvailability(available=False, reason="taken")

    # Every old_slug — from any business — is permanently reserved.
    # The owner may reclaim their own old slug (conflict_old.id == own_rl.id).
    conflict_old = await ReviewLink.find_one({"old_slugs": candidate})
    if conflict_old and (own_rl is None or conflict_old.id != own_rl.id):
        return SlugAvailability(available=False, reason="taken")

    return SlugAvailability(available=True)


@owner_router.get("/businesses/{biz_id}/review-link/qr.png")
async def get_qr(
    biz_id: str, current_user: User = Depends(get_current_user)
) -> Response:
    biz = await _get_owned_business(biz_id, current_user)
    rl = await ReviewLink.find_one(ReviewLink.business_id == biz.id)
    if rl is None:
        raise HTTPException(status_code=404, detail="No review link yet")
    url = _public_url(rl.slug)
    # ERROR_CORRECT_H (High, 30 % recovery) chosen for physical print cards:
    # resilient against smudges, dirt and low-quality printing.  Without a logo
    # overlay M or Q would suffice, but H costs only ~27 % more linear size for
    # a typical review-link URL and is worth it for a card that may last months
    # on a counter.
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
    # Resolution order:
    # 1. Exact slug match — covers pre-M2.7 mixed-case random slugs (e.g. xK3mP9wQrT).
    # 2. Lowercase slug match — covers case-typos on current vanity slugs.
    # 3. Exact old_slug match — covers legacy slugs after an owner rename.
    # 4. Lowercase old_slug match — belt-and-braces for old_slugs.
    slug_lower = slug.lower()
    rl = (
        await ReviewLink.find_one(ReviewLink.slug == slug)
        or await ReviewLink.find_one(ReviewLink.slug == slug_lower)
        or await ReviewLink.find_one({"old_slugs": slug})
        or await ReviewLink.find_one({"old_slugs": slug_lower})
    )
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
