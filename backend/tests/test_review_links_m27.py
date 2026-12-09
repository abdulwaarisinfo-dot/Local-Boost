"""
Backend tests for Milestone 2.7: name-based slugs, slug editing,
PUBLIC_BASE_URL, and QR-code content verification.

──────────────────────────────────────────────────────────────────────────────
THREE TEST CHANGES EXPLAINED (required by M2.7 fix review)
──────────────────────────────────────────────────────────────────────────────

1. test_create_review_link (test_review_links.py)
   BEFORE: assert len(body["slug"]) >= 10
   AFTER:  assert re.match(r"^[a-z0-9][a-z0-9-]*[a-z0-9]$", body["slug"])
   WHY:    The old assertion matched the old code (token_urlsafe(10), always
           ≥ 10 chars).  The CODE changed: slugs are now derived from the
           business name. "Test Cafe" → "test-cafe" (9 chars) broke the
           minimum-length check.  The old assertion was correct for the old
           code; the new assertion tests what actually matters (format).

2. test_patch_slug_invalid_format (this file)
   BEFORE: bad slugs list included "UPPERCASE"
   AFTER:  "UPPERCASE" removed; tested explicitly in
           test_uppercase_slug_normalizes_to_lowercase below
   WHY:    The PATCH endpoint calls .lower().strip() before validation, so
           "UPPERCASE" normalises to "uppercase" — a structurally valid slug.
           The old test was wrong about the design intent: uppercase input is
           accepted and silently normalised, not rejected.  Removing it from
           the error list was correct, but the behaviour now has its own
           explicit test so the design decision is documented.

3. test_old_random_slug_still_resolves (this file)
   BEFORE: legacy slug was "xK3mP9wQrT" (mixed-case), set via PATCH
   AFTER:  legacy slug is "xk3mp9wqrt" (all lowercase), set via PATCH
   WHY:    PATCH normalises input to lowercase, so the DB always stores
           "xk3mp9wqrt" regardless of what the client sent.  The old test was
           testing a slug that could never actually be stored via PATCH,
           masking the real pre-M2.7 concern (token_urlsafe() generated
           mixed-case slugs that must still work).  The real concern is now
           tested in test_legacy_mixed_case_slug_resolves, which injects the
           mixed-case slug directly into the database.
──────────────────────────────────────────────────────────────────────────────
"""
import asyncio
import io
from datetime import datetime, timezone
from unittest.mock import AsyncMock
from unittest.mock import patch as mock_patch

import numpy as np
import cv2
import pytest
import qrcode as qrcode_lib
from PIL import Image
from pymongo.errors import DuplicateKeyError as PyDuplicateKeyError
from starlette.testclient import TestClient

from app.routers.review_links import MAX_RENAMES, RENAME_COOLDOWN, RESERVED_SLUGS, slugify
from tests.conftest import unique_email

PASSWORD = "securepassword123"

BIZ = {
    "name": "Al-Madina Cafe",
    "category": "Food",
    "address": "1 Main St",
    "city": "Cork",
    "country": "Ireland",
    "phone": "+353-21-555-0100",
    "service_area": "Cork",
    "google_review_url": "https://search.google.com/local/writereview?placeid=abc",
}


# ── helpers ──────────────────────────────────────────────────────────────────

def _register(client: TestClient) -> None:
    r = client.post("/auth/register", json={"email": unique_email(), "password": PASSWORD})
    assert r.status_code == 201


def _create_biz(client: TestClient, data: dict = BIZ) -> str:
    r = client.post("/businesses", json=data)
    assert r.status_code == 201
    return r.json()["id"]


def _decode_qr_png(png_bytes: bytes) -> str:
    """Decode the first QR code found in a PNG; returns the text payload."""
    img = Image.open(io.BytesIO(png_bytes)).convert("RGB")
    arr = np.array(img)
    det = cv2.QRCodeDetector()
    data, _, _ = det.detectAndDecode(arr)
    return data


async def _set_slug_raw(current_slug: str, raw_slug: str) -> None:
    """Bypass the PATCH endpoint and write an arbitrary slug directly to the DB.

    Used to simulate pre-M2.7 mixed-case slugs (token_urlsafe) that were stored
    before the PATCH endpoint existed.  mongomock-motor is a synchronous in-memory
    mock, so this is safe to call from asyncio.run() even during a sync test.
    """
    from app.models.review_link import ReviewLink
    coll = ReviewLink.get_motor_collection()
    await coll.update_one({"slug": current_slug}, {"$set": {"slug": raw_slug}})


async def _reset_cooldown(current_slug: str) -> None:
    """Clear last_renamed_at so the next PATCH bypasses the 1-hour cooldown check."""
    from app.models.review_link import ReviewLink
    coll = ReviewLink.get_motor_collection()
    await coll.update_one({"slug": current_slug}, {"$set": {"last_renamed_at": None}})


# ── slugify unit tests ────────────────────────────────────────────────────────

def test_slugify_basic():
    assert slugify("Al-Madina Cafe") == "al-madina-cafe"


def test_slugify_unicode():
    assert slugify("Café du Monde") == "cafe-du-monde"


def test_slugify_multiple_spaces():
    assert slugify("The  Big  Shop") == "the-big-shop"


def test_slugify_special_chars():
    assert slugify("Shop & Save!") == "shop-save"


def test_slugify_empty_fallback():
    assert slugify("!!!") == "review"


def test_slugify_truncates_long_names():
    long_name = "A" * 60
    result = slugify(long_name)
    assert len(result) <= 50


# ── reserved words ────────────────────────────────────────────────────────────

def test_reserved_slugs_blocked(client: TestClient):
    _register(client)
    biz_id = _create_biz(client)
    client.post(f"/businesses/{biz_id}/review-link")

    for word in ("api", "admin", "dashboard", "r"):
        r = client.patch(
            f"/businesses/{biz_id}/review-link",
            json={"slug": word},
        )
        assert r.status_code == 409, f"Expected 409 for reserved word '{word}', got {r.status_code}"


def test_reserved_slug_check_returns_reserved(client: TestClient):
    _register(client)
    biz_id = _create_biz(client)
    r = client.get(f"/businesses/{biz_id}/review-link/slug/check?slug=admin")
    assert r.status_code == 200
    body = r.json()
    assert body["available"] is False
    assert body["reason"] == "reserved"


# ── slug generation from business name ───────────────────────────────────────

def test_created_slug_is_name_based(client: TestClient):
    _register(client)
    biz_id = _create_biz(client)
    r = client.post(f"/businesses/{biz_id}/review-link")
    assert r.status_code == 201
    slug = r.json()["slug"]
    assert slug.startswith("al-madina"), f"Expected name-based slug, got '{slug}'"


def test_slug_collision_numbered(client: TestClient):
    """Two businesses with the same name get al-madina-cafe and al-madina-cafe-2."""
    _register(client)
    biz1 = _create_biz(client)
    slug1 = client.post(f"/businesses/{biz1}/review-link").json()["slug"]

    client.post("/auth/logout")
    _register(client)
    biz2 = _create_biz(client)
    slug2 = client.post(f"/businesses/{biz2}/review-link").json()["slug"]

    assert slug1 != slug2
    assert slug2 == f"{slug1}-2", f"Expected '{slug1}-2', got '{slug2}'"


# ── reserved-word collision avoidance in auto-generation ─────────────────────

def test_reserved_name_gets_biz_suffix(client: TestClient):
    """A business named 'API' should not get the reserved slug 'api'."""
    _register(client)
    reserved_biz = {**BIZ, "name": "API"}
    biz_id = _create_biz(client, reserved_biz)
    r = client.post(f"/businesses/{biz_id}/review-link")
    assert r.status_code == 201
    slug = r.json()["slug"]
    assert slug != "api"
    assert "api" in slug


# ── slug editing ──────────────────────────────────────────────────────────────

def test_patch_slug_updates(client: TestClient):
    _register(client)
    biz_id = _create_biz(client)
    client.post(f"/businesses/{biz_id}/review-link")

    r = client.patch(
        f"/businesses/{biz_id}/review-link",
        json={"slug": "my-custom-slug"},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["slug"] == "my-custom-slug"
    assert body["public_url"].endswith("/r/my-custom-slug")


def test_patch_slug_invalid_format(client: TestClient):
    _register(client)
    biz_id = _create_biz(client)
    client.post(f"/businesses/{biz_id}/review-link")

    # "UPPERCASE" is intentionally NOT in this list: the endpoint normalises it
    # to "uppercase" (a valid slug) rather than rejecting it.  That behaviour is
    # tested explicitly in test_uppercase_slug_normalizes_to_lowercase.
    for bad in ("--starts-hyphen", "has space", "a" * 64, ""):
        r = client.patch(f"/businesses/{biz_id}/review-link", json={"slug": bad})
        assert r.status_code in (422, 409), f"Expected error for '{bad}', got {r.status_code}"


def test_uppercase_slug_normalizes_to_lowercase(client: TestClient):
    """PATCH silently normalises uppercase input to lowercase.

    This is the documented design decision: clients may send any case; the
    server always stores lowercase.  Input "UPPERCASE" → stored "uppercase".
    The old test_patch_slug_invalid_format incorrectly expected a 422 for this.
    """
    _register(client)
    biz_id = _create_biz(client)
    client.post(f"/businesses/{biz_id}/review-link")

    r = client.patch(f"/businesses/{biz_id}/review-link", json={"slug": "UPPERCASE"})
    assert r.status_code == 200
    assert r.json()["slug"] == "uppercase"


def test_patch_slug_taken(client: TestClient):
    _register(client)
    biz1 = _create_biz(client)
    r = client.post(f"/businesses/{biz1}/review-link")
    slug1 = r.json()["slug"]

    client.post("/auth/logout")
    _register(client)
    biz2 = _create_biz(client)
    client.post(f"/businesses/{biz2}/review-link")

    r = client.patch(f"/businesses/{biz2}/review-link", json={"slug": slug1})
    assert r.status_code == 409


def test_check_slug_available(client: TestClient):
    _register(client)
    biz_id = _create_biz(client)
    r = client.get(f"/businesses/{biz_id}/review-link/slug/check?slug=totally-unique-xyz")
    assert r.status_code == 200
    assert r.json()["available"] is True


def test_check_slug_taken(client: TestClient):
    _register(client)
    biz1 = _create_biz(client)
    slug = client.post(f"/businesses/{biz1}/review-link").json()["slug"]

    client.post("/auth/logout")
    _register(client)
    biz2 = _create_biz(client)
    client.post(f"/businesses/{biz2}/review-link")

    r = client.get(f"/businesses/{biz2}/review-link/slug/check?slug={slug}")
    assert r.status_code == 200
    body = r.json()
    assert body["available"] is False
    assert body["reason"] == "taken"


# ── slug availability check: auth, rate-limit, no data leak ──────────────────

def test_check_slug_requires_auth(client: TestClient):
    """The slug check endpoint must reject unauthenticated requests."""
    _register(client)
    biz_id = _create_biz(client)
    client.post("/auth/logout")

    r = client.get(f"/businesses/{biz_id}/review-link/slug/check?slug=something")
    assert r.status_code in (401, 403)


def test_check_slug_no_data_leak(client: TestClient):
    """The slug check response never reveals which business owns a slug.

    The response body must contain only the two documented keys: available and
    reason.  Business name, id, owner, or any other identifying information
    must not appear.
    """
    _register(client)
    biz1 = _create_biz(client)
    slug = client.post(f"/businesses/{biz1}/review-link").json()["slug"]

    client.post("/auth/logout")
    _register(client)
    biz2 = _create_biz(client)

    r = client.get(f"/businesses/{biz2}/review-link/slug/check?slug={slug}")
    assert r.status_code == 200
    body = r.json()
    assert set(body.keys()) <= {"available", "reason"}
    assert body["available"] is False


# ── old_slugs permanent history ───────────────────────────────────────────────

def test_all_old_slugs_resolve(client: TestClient):
    """After multiple renames, every previous slug still resolves to the same business.

    Old QR codes must work forever — no slug is ever evicted from the history.
    """
    _register(client)
    biz_id = _create_biz(client)
    first_slug = client.post(f"/businesses/{biz_id}/review-link").json()["slug"]

    history = [first_slug]
    current = first_slug
    for i in range(3):
        asyncio.run(_reset_cooldown(current))
        new = f"history-slug-{i}"
        r = client.patch(f"/businesses/{biz_id}/review-link", json={"slug": new})
        assert r.status_code == 200, f"rename {i} failed: {r.text}"
        history.append(current)
        current = new

    # Every old slug (excluding current) must resolve to the same business.
    for slug in history:
        r = client.get(f"/public/review-links/{slug}")
        assert r.status_code == 200, f"Old slug '{slug}' should resolve forever"
        assert r.json()["business_name"] == BIZ["name"]


def test_other_biz_cannot_claim_old_slug(client: TestClient):
    """Another business cannot claim a slug that was previously used by any business."""
    _register(client)
    biz_id = _create_biz(client)
    slug_a = client.post(f"/businesses/{biz_id}/review-link").json()["slug"]

    # Rename biz1 away from slug_a — it is now in old_slugs.
    r = client.patch(f"/businesses/{biz_id}/review-link", json={"slug": "biz1-new-slug"})
    assert r.status_code == 200

    # Register a second business and try to take slug_a.
    client.post("/auth/logout")
    _register(client)
    biz2 = _create_biz(client)
    client.post(f"/businesses/{biz2}/review-link")

    r = client.patch(f"/businesses/{biz2}/review-link", json={"slug": slug_a})
    assert r.status_code == 409
    assert "previously used" in r.json()["detail"].lower()


def test_owner_can_switch_back_to_old_slug(client: TestClient):
    """An owner may reclaim one of their own retired slugs.

    The slug is restored as the active slug; the temp slug takes its place
    in old_slugs.  Both public URLs must resolve correctly after the switch.
    """
    _register(client)
    biz_id = _create_biz(client)
    slug_original = client.post(f"/businesses/{biz_id}/review-link").json()["slug"]

    # First rename: original → temp.
    r = client.patch(f"/businesses/{biz_id}/review-link", json={"slug": "temp-slug"})
    assert r.status_code == 200

    # Switch back: temp → original.
    asyncio.run(_reset_cooldown("temp-slug"))
    r = client.patch(f"/businesses/{biz_id}/review-link", json={"slug": slug_original})
    assert r.status_code == 200
    assert r.json()["slug"] == slug_original

    # Both slugs must resolve.
    assert client.get(f"/public/review-links/{slug_original}").status_code == 200
    assert client.get("/public/review-links/temp-slug").status_code == 200


# ── rename limit ──────────────────────────────────────────────────────────────

def test_rename_limit_enforced(client: TestClient):
    """After MAX_RENAMES successful renames, the next attempt returns 409."""
    _register(client)
    biz_id = _create_biz(client)
    link = client.post(f"/businesses/{biz_id}/review-link")
    current = link.json()["slug"]

    for i in range(MAX_RENAMES):
        asyncio.run(_reset_cooldown(current))
        new = f"limit-slug-{i}"
        r = client.patch(f"/businesses/{biz_id}/review-link", json={"slug": new})
        assert r.status_code == 200, (
            f"Rename {i + 1} of {MAX_RENAMES} should succeed: {r.text}"
        )
        current = new

    # One more rename — must be rejected.
    asyncio.run(_reset_cooldown(current))
    r = client.patch(f"/businesses/{biz_id}/review-link", json={"slug": "over-limit"})
    assert r.status_code == 409
    assert str(MAX_RENAMES) in r.json()["detail"]


def test_rename_cooldown_enforced(client: TestClient):
    """A second rename within the cooldown window returns 429.

    Cooldown is RENAME_COOLDOWN (1 hour). The first rename sets
    last_renamed_at = now(); the immediate second attempt sees elapsed ≈ 0.
    """
    _register(client)
    biz_id = _create_biz(client)
    client.post(f"/businesses/{biz_id}/review-link")

    # First rename — succeeds, starts cooldown.
    r = client.patch(f"/businesses/{biz_id}/review-link", json={"slug": "cooldown-first"})
    assert r.status_code == 200

    # Immediate second rename — must hit cooldown.
    r = client.patch(f"/businesses/{biz_id}/review-link", json={"slug": "cooldown-second"})
    assert r.status_code == 429


# ── slug check treats ALL old_slugs as taken ─────────────────────────────────

def test_check_slug_old_slug_of_other_biz_taken(client: TestClient):
    """The slug check returns taken for a slug retired by another business."""
    _register(client)
    biz1 = _create_biz(client)
    slug_a = client.post(f"/businesses/{biz1}/review-link").json()["slug"]

    # Rename biz1 away from slug_a.
    r = client.patch(f"/businesses/{biz1}/review-link", json={"slug": "biz1-current"})
    assert r.status_code == 200

    # Second user checks availability of the now-retired slug_a.
    client.post("/auth/logout")
    _register(client)
    biz2 = _create_biz(client)

    r = client.get(f"/businesses/{biz2}/review-link/slug/check?slug={slug_a}")
    body = r.json()
    assert body["available"] is False
    assert body["reason"] == "taken"


def test_check_slug_own_old_slug_is_available(client: TestClient):
    """An owner checking their own retired slug gets available=True (switch-back allowed)."""
    _register(client)
    biz_id = _create_biz(client)
    slug_a = client.post(f"/businesses/{biz_id}/review-link").json()["slug"]

    r = client.patch(f"/businesses/{biz_id}/review-link", json={"slug": "new-active-slug"})
    assert r.status_code == 200

    # The owner checks their own old slug — should be available to them.
    r = client.get(f"/businesses/{biz_id}/review-link/slug/check?slug={slug_a}")
    body = r.json()
    assert body["available"] is True


# ── old slug resolution (backward compatibility) ──────────────────────────────

def test_old_random_slug_still_resolves(client: TestClient):
    """A lowercase legacy-style slug set via PATCH resolves via the public endpoint."""
    _register(client)
    biz_id = _create_biz(client)
    client.post(f"/businesses/{biz_id}/review-link")

    # Must be lowercase — PATCH normalises before storing.
    legacy = "xk3mp9wqrt"
    r = client.patch(f"/businesses/{biz_id}/review-link", json={"slug": legacy})
    assert r.status_code == 200

    r2 = client.get(f"/public/review-links/{legacy}")
    assert r2.status_code == 200
    assert r2.json()["business_name"] == BIZ["name"]


def test_legacy_mixed_case_slug_resolves(client: TestClient):
    """A pre-M2.7 mixed-case slug stored directly in the DB resolves via the public route.

    Before M2.7, slugs were generated by token_urlsafe(10), which produces
    mixed-case strings like "xK3mP9wQrT".  The PATCH endpoint (added in M2.7)
    always normalises to lowercase, so these slugs could only enter the DB via
    the old create endpoint.  This test bypasses PATCH and injects the slug
    directly, confirming that public_get's exact-match check (step 1) covers it.
    """
    _register(client)
    biz_id = _create_biz(client)
    link = client.post(f"/businesses/{biz_id}/review-link").json()

    asyncio.run(_set_slug_raw(link["slug"], "xK3mP9wQrT"))

    r = client.get("/public/review-links/xK3mP9wQrT")
    assert r.status_code == 200
    assert r.json()["business_name"] == BIZ["name"]


def test_patch_old_slug_still_resolves(client: TestClient):
    """After an owner changes slug A → B, the old slug A must still resolve."""
    _register(client)
    biz_id = _create_biz(client)
    slug_a = client.post(f"/businesses/{biz_id}/review-link").json()["slug"]

    r = client.patch(f"/businesses/{biz_id}/review-link", json={"slug": "my-new-slug"})
    assert r.status_code == 200
    assert r.json()["slug"] == "my-new-slug"

    r2 = client.get(f"/public/review-links/{slug_a}")
    assert r2.status_code == 200
    assert r2.json()["business_name"] == BIZ["name"]


def test_vanity_slug_case_insensitive(client: TestClient):
    """A customer typing the slug in any case must land on the review page."""
    _register(client)
    biz_id = _create_biz(client)
    slug = client.post(f"/businesses/{biz_id}/review-link").json()["slug"]

    upper = slug.upper()
    r = client.get(f"/public/review-links/{upper}")
    assert r.status_code == 200
    assert r.json()["business_name"] == BIZ["name"]


# ── slug uniqueness: DuplicateKeyError handling ───────────────────────────────

def test_concurrent_patch_duplicate_key(client: TestClient):
    """If a concurrent request wins the slug race, PATCH must return 409 (not 500)."""
    _register(client)
    biz_id = _create_biz(client)
    client.post(f"/businesses/{biz_id}/review-link")

    with mock_patch(
        "app.routers.review_links.ReviewLink.save",
        new_callable=AsyncMock,
        side_effect=PyDuplicateKeyError("E11000 duplicate key error"),
    ):
        r = client.patch(
            f"/businesses/{biz_id}/review-link",
            json={"slug": "race-condition-slug"},
        )
    assert r.status_code == 409


# ── no regex injection via slug parameter ────────────────────────────────────

def test_public_slug_regex_chars_returns_404(client: TestClient):
    """A slug containing regex metacharacters must not match real slugs."""
    _register(client)
    biz_id = _create_biz(client)
    client.post(f"/businesses/{biz_id}/review-link")
    r = client.get("/public/review-links/al-madina.cafe")
    assert r.status_code == 404


# ── QR code content tests ────────────────────────────────────────────────────

def _make_qr_png(url: str, box_size: int = 10) -> bytes:
    """Generate a QR PNG the same way the endpoint does, with optional box_size."""
    qr = qrcode_lib.QRCode(
        error_correction=qrcode_lib.constants.ERROR_CORRECT_H,
        box_size=box_size,
        border=4,
    )
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_qr_decodes_to_review_url_default_size():
    url = "https://localhost:3000/r/al-madina-cafe"
    png = _make_qr_png(url, box_size=10)
    decoded = _decode_qr_png(png)
    assert decoded == url, f"QR decoded to '{decoded}', expected '{url}'"


def test_qr_decodes_to_review_url_small_size():
    url = "https://localhost:3000/r/al-madina-cafe"
    png = _make_qr_png(url, box_size=3)
    decoded = _decode_qr_png(png)
    assert decoded == url, f"Small QR decoded to '{decoded}', expected '{url}'"


def test_qr_endpoint_png_decodes(client: TestClient):
    """Integration: QR endpoint → PNG → decode → equals public_url."""
    _register(client)
    biz_id = _create_biz(client)
    link = client.post(f"/businesses/{biz_id}/review-link").json()
    expected_url = link["public_url"]

    r = client.get(f"/businesses/{biz_id}/review-link/qr.png")
    assert r.status_code == 200
    decoded = _decode_qr_png(r.content)
    assert decoded == expected_url, f"QR endpoint decoded to '{decoded}', expected '{expected_url}'"
