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
    assert len(body["slug"]) >= 10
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
    assert set(body.keys()) == {"business_name", "city", "google_review_url"}
    assert body["business_name"] == BUSINESS_WITH_REVIEW_URL["name"]
    assert body["city"] == BUSINESS_WITH_REVIEW_URL["city"]
    assert body["google_review_url"] == BUSINESS_WITH_REVIEW_URL["google_review_url"]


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
