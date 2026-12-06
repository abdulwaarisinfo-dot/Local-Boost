import json

from starlette.testclient import TestClient

from tests.conftest import unique_email

PASSWORD = "securepassword123"


def test_register_success(client: TestClient) -> None:
    r = client.post("/auth/register", json={"email": unique_email(), "password": PASSWORD})
    assert r.status_code == 201
    body = r.json()
    assert "id" in body
    assert "email" in body
    assert "password_hash" not in body
    assert "password" not in body


def test_register_duplicate_email(client: TestClient) -> None:
    email = unique_email()
    client.post("/auth/register", json={"email": email, "password": PASSWORD})
    r = client.post("/auth/register", json={"email": email, "password": PASSWORD})
    assert r.status_code == 400


def test_register_short_password(client: TestClient) -> None:
    r = client.post("/auth/register", json={"email": unique_email(), "password": "short"})
    assert r.status_code == 422


def test_register_invalid_email(client: TestClient) -> None:
    r = client.post("/auth/register", json={"email": "not-an-email", "password": PASSWORD})
    assert r.status_code == 422


def test_login_success(client: TestClient) -> None:
    email = unique_email()
    client.post("/auth/register", json={"email": email, "password": PASSWORD})
    r = client.post("/auth/login", json={"email": email, "password": PASSWORD})
    assert r.status_code == 200
    body = r.json()
    assert "password_hash" not in body
    assert "password" not in body


def test_login_wrong_password(client: TestClient) -> None:
    email = unique_email()
    client.post("/auth/register", json={"email": email, "password": PASSWORD})
    r = client.post("/auth/login", json={"email": email, "password": "wrongpassword99"})
    assert r.status_code == 401
    assert r.json()["detail"] == "Invalid email or password"


def test_login_unknown_email(client: TestClient) -> None:
    r = client.post("/auth/login", json={"email": unique_email(), "password": PASSWORD})
    assert r.status_code == 401
    assert r.json()["detail"] == "Invalid email or password"


def test_me_authenticated(client: TestClient) -> None:
    email = unique_email()
    client.post("/auth/register", json={"email": email, "password": PASSWORD})
    r = client.get("/auth/me")
    assert r.status_code == 200
    body = r.json()
    assert body["email"] == email
    assert "password_hash" not in body


def test_me_unauthenticated(client: TestClient) -> None:
    r = client.get("/auth/me")
    assert r.status_code == 401


def test_logout(client: TestClient) -> None:
    client.post("/auth/register", json={"email": unique_email(), "password": PASSWORD})
    r = client.post("/auth/logout")
    assert r.status_code == 200
    r2 = client.get("/auth/me")
    assert r2.status_code == 401


def test_password_hash_never_in_response(client: TestClient) -> None:
    email = unique_email()
    r = client.post("/auth/register", json={"email": email, "password": PASSWORD})
    raw = r.text
    assert "password_hash" not in raw
    assert PASSWORD not in raw


def test_auth_cookie_attributes_development(client: TestClient) -> None:
    """Cookie must be HttpOnly and SameSite=Lax; must NOT be Secure in development."""
    r = client.post("/auth/register", json={"email": unique_email(), "password": PASSWORD})
    assert r.status_code == 201
    cookie = r.headers.get("set-cookie", "")
    assert cookie, "No Set-Cookie header in register response"
    cookie_lower = cookie.lower()
    assert "httponly" in cookie_lower, f"HttpOnly missing from: {cookie}"
    assert "samesite=lax" in cookie_lower, f"SameSite=Lax missing from: {cookie}"
    # In development the Secure flag must be absent so local http:// works
    assert "secure" not in cookie_lower, f"Secure should not be set in development: {cookie}"


def test_auth_cookie_secure_in_production(client: TestClient) -> None:
    """Cookie must carry the Secure flag when ENVIRONMENT=production."""
    from unittest.mock import patch
    from app import settings as settings_module

    with patch.object(settings_module.settings, "environment", "production"):
        r = client.post("/auth/register", json={"email": unique_email(), "password": PASSWORD})
    assert r.status_code == 201
    cookie = r.headers.get("set-cookie", "")
    assert cookie, "No Set-Cookie header in register response"
    cookie_lower = cookie.lower()
    assert "secure" in cookie_lower, f"Secure flag missing in production: {cookie}"
    assert "httponly" in cookie_lower, f"HttpOnly missing in production: {cookie}"
    assert "samesite=lax" in cookie_lower, f"SameSite=Lax missing in production: {cookie}"
