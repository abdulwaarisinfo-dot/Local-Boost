import re
import struct

import pytest
from starlette.testclient import TestClient

from tests.conftest import unique_email

PASSWORD = "securepassword123"

BUSINESS_WITH_REVIEW_URL = {
    "name": "Test Cafe",
    "category": "Food",
    "address": "1 Main St",
    "city": "Cork",
    "country": "Ireland",
    "phone": "+353-21-555-0100",
    "service_area": "Cork",
    "google_review_url": "https://search.google.com/local/writereview?placeid=abc",
}

BUSINESS_NO_REVIEW_URL = {
    "name": "Silent Shop",
    "category": "Retail",
    "address": "2 Side St",
    "city": "Cork",
    "country": "Ireland",
    "phone": "+353-21-555-0101",
    "service_area": "Cork",
}


def _register(client: TestClient) -> None:
    r = client.post("/auth/register", json={"email": unique_email(), "password": PASSWORD})
    assert r.status_code == 201


def _create_biz(client: TestClient, data: dict) -> str:
    r = client.post("/businesses", json=data)
    assert r.status_code == 201
    return r.json()["id"]


def test_create_review_link(client: TestClient) -> None:
    _register(client)
    biz_id = _create_biz(client, BUSINESS_WITH_REVIEW_URL)
    r = client.post(f"/businesses/{biz_id}/review-link")
    assert r.status_code == 201
    body = r.json()
    assert "slug" in body
    # M2.7: slug is name-based; validate format rather than minimum length.
    # Old assertion was `len(body["slug"]) >= 10` (correct for token_urlsafe(10)).
    # The CODE changed: slugs are now name-derived, so "Test Cafe" → "test-cafe"
    # (9 chars). The old assertion was right for the old code; this new assertion
    # is right for the new code.
    assert re.match(r"^[a-z0-9][a-z0-9-]*[a-z0-9]$", body["slug"])
    assert body["public_url"].endswith("/r/" + body["slug"])
    assert body["click_count"] == 0


def test_create_review_link_idempotent(client: TestClient) -> None:
    _register(client)
    biz_id = _create_biz(client, BUSINESS_WITH_REVIEW_URL)
    r1 = client.post(f"/businesses/{biz_id}/review-link")
    r2 = client.post(f"/businesses/{biz_id}/review-link")
    assert r1.status_code == 201
    # Second call returns existing — FastAPI may return 200 or 201 depending on status_code override;
    # the important thing is same slug
    assert r1.json()["slug"] == r2.json()["slug"]


def test_create_review_link_no_google_url(client: TestClient) -> None:
    _register(client)
    biz_id = _create_biz(client, BUSINESS_NO_REVIEW_URL)
    r = client.post(f"/businesses/{biz_id}/review-link")
    assert r.status_code == 400


def test_get_review_link(client: TestClient) -> None:
    _register(client)
    biz_id = _create_biz(client, BUSINESS_WITH_REVIEW_URL)
    client.post(f"/businesses/{biz_id}/review-link")
    r = client.get(f"/businesses/{biz_id}/review-link")
    assert r.status_code == 200
    assert "slug" in r.json()


def test_ownership_isolation(client: TestClient) -> None:
    _register(client)
    biz_id = _create_biz(client, BUSINESS_WITH_REVIEW_URL)
    client.post(f"/businesses/{biz_id}/review-link")

    client.post("/auth/logout")
    _register(client)

    r = client.get(f"/businesses/{biz_id}/review-link")
    assert r.status_code == 404

    r2 = client.post(f"/businesses/{biz_id}/review-link")
    assert r2.status_code == 404


def test_public_endpoint_fields(client: TestClient) -> None:
    _register(client)
    biz_id = _create_biz(client, BUSINESS_WITH_REVIEW_URL)
    slug = client.post(f"/businesses/{biz_id}/review-link").json()["slug"]

    r = client.get(f"/public/review-links/{slug}")
    assert r.status_code == 200
    body = r.json()
    assert {"business_name", "city", "google_review_url", "chips", "sentence_starters"} <= set(body.keys())
    assert body["business_name"] == BUSINESS_WITH_REVIEW_URL["name"]
    assert body["city"] == BUSINESS_WITH_REVIEW_URL["city"]
    assert body["google_review_url"] == BUSINESS_WITH_REVIEW_URL["google_review_url"]
    # chips must be a non-empty list of objects with id/en/ur
    assert isinstance(body["chips"], list) and len(body["chips"]) > 0
    assert {"id", "en", "ur"} <= set(body["chips"][0].keys())
    # sentence_starters must be a non-empty list with en/ur
    assert isinstance(body["sentence_starters"], list) and len(body["sentence_starters"]) > 0
    assert {"en", "ur"} <= set(body["sentence_starters"][0].keys())


def test_public_endpoint_unknown_slug(client: TestClient) -> None:
    r = client.get("/public/review-links/doesnotexist999")
    assert r.status_code == 404


def test_click_increments(client: TestClient) -> None:
    _register(client)
    biz_id = _create_biz(client, BUSINESS_WITH_REVIEW_URL)
    slug = client.post(f"/businesses/{biz_id}/review-link").json()["slug"]

    client.post(f"/public/review-links/{slug}/click")
    client.post(f"/public/review-links/{slug}/click")

    r = client.get(f"/businesses/{biz_id}/review-link")
    assert r.json()["click_count"] == 2


def test_click_unknown_slug(client: TestClient) -> None:
    r = client.post("/public/review-links/doesnotexist999/click")
    assert r.status_code == 404


def test_qr_returns_png(client: TestClient) -> None:
    _register(client)
    biz_id = _create_biz(client, BUSINESS_WITH_REVIEW_URL)
    client.post(f"/businesses/{biz_id}/review-link")

    r = client.get(f"/businesses/{biz_id}/review-link/qr.png")
    assert r.status_code == 200
    assert r.headers["content-type"] == "image/png"
    # PNG magic bytes: \x89PNG
    assert r.content[:4] == b"\x89PNG"


def test_event_increments(client: TestClient) -> None:
    _register(client)
    biz_id = _create_biz(client, BUSINESS_WITH_REVIEW_URL)
    slug = client.post(f"/businesses/{biz_id}/review-link").json()["slug"]

    for event_type in ("open", "copy", "skip", "whatsapp"):
        r = client.post(f"/public/review-links/{slug}/event", json={"type": event_type})
        assert r.status_code == 200, f"event {event_type} failed: {r.text}"

    link = client.get(f"/businesses/{biz_id}/review-link").json()
    assert link["open_count"] == 1
    assert link["copy_count"] == 1
    assert link["skip_count"] == 1
    assert link["whatsapp_count"] == 1


def test_event_unknown_slug(client: TestClient) -> None:
    r = client.post("/public/review-links/doesnotexist999/event", json={"type": "open"})
    assert r.status_code == 404


def test_event_invalid_type(client: TestClient) -> None:
    _register(client)
    biz_id = _create_biz(client, BUSINESS_WITH_REVIEW_URL)
    slug = client.post(f"/businesses/{biz_id}/review-link").json()["slug"]

    r = client.post(f"/public/review-links/{slug}/event", json={"type": "invalid"})
    assert r.status_code == 422


def test_owner_response_includes_analytics_counts(client: TestClient) -> None:
    _register(client)
    biz_id = _create_biz(client, BUSINESS_WITH_REVIEW_URL)
    slug = client.post(f"/businesses/{biz_id}/review-link").json()["slug"]

    client.post(f"/public/review-links/{slug}/event", json={"type": "open"})
    client.post(f"/public/review-links/{slug}/event", json={"type": "open"})

    link = client.get(f"/businesses/{biz_id}/review-link").json()
    assert {"open_count", "copy_count", "skip_count", "whatsapp_count"} <= set(link.keys())
    assert link["open_count"] == 2
