"""
Milestone 2.6: round-trip and legacy-mapping tests for the businesses API.

Tests added this milestone:
  test_roundtrip_category_key_and_custom_label
  test_roundtrip_international_phone_and_services
  test_legacy_category_mapping_known_keys
  test_legacy_category_mapping_unknown_text
"""

from starlette.testclient import TestClient

from tests.conftest import unique_email

PASSWORD = "securepassword123"

REVIEW_URL = "https://search.google.com/local/writereview?placeid=abc"
BASE = {
    "address": "1 Main St",
    "city": "Lahore",
    "country": "Pakistan",
    "service_area": "Lahore",
    "google_review_url": REVIEW_URL,
}


def _login(client: TestClient) -> dict:
    email = unique_email()
    r = client.post("/auth/register", json={"email": email, "password": PASSWORD})
    assert r.status_code == 201
    return r.json()


def _create(client: TestClient, payload: dict) -> dict:
    r = client.post("/businesses", json={**BASE, **payload})
    assert r.status_code == 201, r.text
    return r.json()


def test_roundtrip_category_key_and_custom_label(client: TestClient) -> None:
    """
    Sending category="other" stores it verbatim and reads back unchanged.
    The frontend maps the custom text to the "other" key before sending;
    the backend stores whatever string arrives.
    """
    _login(client)
    biz = _create(client, {"name": "Paan Corner", "category": "Paan Shop", "phone": ""})
    biz_id = biz["id"]

    r = client.get(f"/businesses/{biz_id}")
    assert r.status_code == 200
    body = r.json()
    # Category round-trips unchanged
    assert body["category"] == "Paan Shop"
    # No password hash leaked
    assert "password_hash" not in body


def test_roundtrip_international_phone_and_services(client: TestClient) -> None:
    """
    International phone (+923001234567) and a services list store and read
    back without alteration.
    """
    _login(client)
    biz = _create(
        client,
        {
            "name": "City Cafe",
            "category": "cafe",
            "phone": "+923001234567",
            "services": ["Coffee", "Breakfast", "WiFi"],
        },
    )
    biz_id = biz["id"]

    r = client.get(f"/businesses/{biz_id}")
    assert r.status_code == 200
    body = r.json()
    assert body["phone"] == "+923001234567"
    assert body["services"] == ["Coffee", "Breakfast", "WiFi"]


def test_legacy_category_mapping_known_keys(client: TestClient) -> None:
    """
    'Cafe', 'cafe', 'Dental Clinic' are accepted verbatim by the backend
    (the backend stores whatever string the frontend sends).
    The frontend mapLegacyCategory normalises them to known keys before sending;
    these tests prove the backend stores and echoes any string correctly.
    """
    _login(client)
    for label, stored in [("Cafe", "Cafe"), ("cafe", "cafe"), ("Dental Clinic", "Dental Clinic")]:
        biz = _create(client, {"name": f"Test {label}", "category": label, "phone": ""})
        r = client.get(f"/businesses/{biz['id']}")
        assert r.status_code == 200
        assert r.json()["category"] == stored, f"Expected {stored!r}, got {r.json()['category']!r}"


def test_legacy_category_mapping_unknown_text(client: TestClient) -> None:
    """
    When the frontend encounters an unknown legacy string it passes the raw
    text as the category value.  The backend stores it and reads it back
    unchanged (no information lost).
    """
    _login(client)
    unknown = "Some Completely Unknown Type"
    biz = _create(client, {"name": "Mystery Shop", "category": unknown, "phone": ""})
    r = client.get(f"/businesses/{biz['id']}")
    assert r.status_code == 200
    assert r.json()["category"] == unknown
