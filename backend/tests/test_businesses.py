from starlette.testclient import TestClient

from tests.conftest import unique_email

PASSWORD = "securepassword123"

BUSINESS_DATA = {
    "name": "Test Plumbing",
    "category": "Plumbing",
    "address": "1 Main St",
    "city": "Dublin",
    "country": "Ireland",
    "phone": "+353-1-555-0100",
    "service_area": "Dublin",
    "google_review_url": "https://search.google.com/local/writereview?placeid=abc",
}


def _register_and_login(client: TestClient) -> dict:
    email = unique_email()
    r = client.post("/auth/register", json={"email": email, "password": PASSWORD})
    assert r.status_code == 201
    return r.json()


def test_create_business(client: TestClient) -> None:
    _register_and_login(client)
    r = client.post("/businesses", json=BUSINESS_DATA)
    assert r.status_code == 201
    body = r.json()
    assert body["name"] == BUSINESS_DATA["name"]
    assert "owner_id" in body
    assert "password_hash" not in body


def test_list_businesses(client: TestClient) -> None:
    _register_and_login(client)
    client.post("/businesses", json=BUSINESS_DATA)
    r = client.get("/businesses")
    assert r.status_code == 200
    assert len(r.json()) == 1


def test_get_business(client: TestClient) -> None:
    _register_and_login(client)
    biz_id = client.post("/businesses", json=BUSINESS_DATA).json()["id"]
    r = client.get(f"/businesses/{biz_id}")
    assert r.status_code == 200
    assert r.json()["id"] == biz_id


def test_update_business(client: TestClient) -> None:
    _register_and_login(client)
    biz_id = client.post("/businesses", json=BUSINESS_DATA).json()["id"]
    updated = {**BUSINESS_DATA, "name": "Updated Plumbing"}
    r = client.put(f"/businesses/{biz_id}", json=updated)
    assert r.status_code == 200
    assert r.json()["name"] == "Updated Plumbing"


def test_ownership_isolation(client: TestClient) -> None:
    _register_and_login(client)
    biz_id = client.post("/businesses", json=BUSINESS_DATA).json()["id"]

    # Log out and register a second user
    client.post("/auth/logout")
    _register_and_login(client)

    r = client.get(f"/businesses/{biz_id}")
    assert r.status_code == 404

    r2 = client.put(f"/businesses/{biz_id}", json={**BUSINESS_DATA, "name": "Hacked"})
    assert r2.status_code == 404


def test_list_only_own_businesses(client: TestClient) -> None:
    _register_and_login(client)
    client.post("/businesses", json=BUSINESS_DATA)

    client.post("/auth/logout")
    _register_and_login(client)

    r = client.get("/businesses")
    assert r.status_code == 200
    assert r.json() == []


def test_max_businesses_limit(client: TestClient) -> None:
    _register_and_login(client)
    for _ in range(5):
        r = client.post("/businesses", json=BUSINESS_DATA)
        assert r.status_code == 201
    r = client.post("/businesses", json=BUSINESS_DATA)
    assert r.status_code == 400


def test_google_review_url_must_be_https(client: TestClient) -> None:
    _register_and_login(client)
    bad_data = {**BUSINESS_DATA, "google_review_url": "http://search.google.com/review"}
    r = client.post("/businesses", json=bad_data)
    assert r.status_code == 422


def test_google_review_url_must_be_allowed_host(client: TestClient) -> None:
    _register_and_login(client)
    bad_data = {**BUSINESS_DATA, "google_review_url": "https://evil.com/fake-review"}
    r = client.post("/businesses", json=bad_data)
    assert r.status_code == 422


def test_businesses_require_auth(client: TestClient) -> None:
    r = client.get("/businesses")
    assert r.status_code == 401
