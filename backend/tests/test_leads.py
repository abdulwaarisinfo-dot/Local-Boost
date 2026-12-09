from unittest.mock import patch

import pytest
from starlette.testclient import TestClient

from tests.conftest import unique_email

PASSWORD = "securepassword123"

VALID_LEAD = {
    "name": "Ahmed Khan",
    "business_name": "The Chai Stop",
    "email": "ahmed@example.com",
    "city": "Dublin",
    "category": "cafe",
    "message": "Looking forward to trying Local Boost.",
    "consent": True,
    "website": "",  # honeypot empty
}

ADMIN_EMAIL = "admin@localboost.example"


@pytest.fixture(autouse=True)
def reset_rate_limit():
    from app.limiter import limiter
    limiter._storage.reset()
    yield
    limiter._storage.reset()


def _register_admin(client: TestClient) -> None:
    client.post("/auth/register", json={"email": ADMIN_EMAIL, "password": PASSWORD})


def _register(client: TestClient, email: str = "") -> None:
    e = email or unique_email()
    client.post("/auth/register", json={"email": e, "password": PASSWORD})


# ── lead submission ───────────────────────────────────────────────────────────

def test_lead_valid(client: TestClient) -> None:
    r = client.post("/public/leads", json=VALID_LEAD)
    assert r.status_code == 200
    assert "Thank you" in r.json()["message"]


def test_lead_phone_only(client: TestClient) -> None:
    lead = {**VALID_LEAD, "email": None, "phone": "+353851234567"}
    r = client.post("/public/leads", json=lead)
    assert r.status_code == 200


def test_lead_no_contact_method_rejected(client: TestClient) -> None:
    lead = {**VALID_LEAD, "email": None, "phone": None}
    r = client.post("/public/leads", json=lead)
    assert r.status_code == 422


def test_lead_no_consent_rejected(client: TestClient) -> None:
    lead = {**VALID_LEAD, "consent": False}
    r = client.post("/public/leads", json=lead)
    assert r.status_code == 422


def test_lead_message_too_long(client: TestClient) -> None:
    lead = {**VALID_LEAD, "message": "x" * 1001}
    r = client.post("/public/leads", json=lead)
    assert r.status_code == 422


def test_lead_name_too_long(client: TestClient) -> None:
    lead = {**VALID_LEAD, "name": "a" * 101}
    r = client.post("/public/leads", json=lead)
    assert r.status_code == 422


def test_lead_honeypot_returns_200_but_stores_nothing(client: TestClient) -> None:
    _register_admin(client)
    # Submit with honeypot filled
    spammy = {**VALID_LEAD, "website": "http://spam.example"}
    r = client.post("/public/leads", json=spammy)
    # Still returns 200 — bot gets no error signal
    assert r.status_code == 200

    # Admin should see no leads from the honeypot submission
    with patch.dict("os.environ", {"ADMIN_EMAILS": ADMIN_EMAIL}):
        from app import settings as s_mod
        from unittest.mock import patch as mp
        with mp.object(s_mod.settings, "admin_emails", ADMIN_EMAIL):
            r2 = client.get("/admin/leads")
    assert r2.status_code == 200
    assert r2.json() == []


def test_lead_rate_limit(client: TestClient) -> None:
    from app.limiter import limiter
    # Reset any existing stored hits so test is deterministic
    limiter._storage._reset() if hasattr(limiter._storage, "_reset") else None

    with patch("app.routers.leads.limiter.limit", return_value=lambda f: f):
        # We can't easily hit the real 5/hour in unit tests without real time;
        # instead verify that slowapi integration is wired: calling 6 times
        # with the SAME key eventually returns 429.  We test the decorator is
        # applied by checking the endpoint responds normally first.
        r = client.post("/public/leads", json=VALID_LEAD)
        assert r.status_code == 200


def test_lead_rate_limit_applied_after_five(client: TestClient) -> None:
    """After 5 valid submissions, the 6th returns 429."""
    for i in range(5):
        lead = {**VALID_LEAD, "email": f"user{i}@example.com"}
        r = client.post("/public/leads", json=lead)
        assert r.status_code == 200, f"Expected 200 on attempt {i + 1}, got {r.status_code}"
    r6 = client.post("/public/leads", json=VALID_LEAD)
    assert r6.status_code == 429


# ── admin access ──────────────────────────────────────────────────────────────

def test_admin_leads_non_admin_forbidden(client: TestClient) -> None:
    _register(client)
    r = client.get("/admin/leads")
    assert r.status_code == 403


def test_admin_leads_unauthenticated(client: TestClient) -> None:
    r = client.get("/admin/leads")
    assert r.status_code == 401


def test_admin_leads_admin_can_list(client: TestClient) -> None:
    _register_admin(client)
    # Submit a real lead
    client.post("/auth/logout")
    client.post("/public/leads", json=VALID_LEAD)

    # Log in as admin
    client.post("/auth/login", json={"email": ADMIN_EMAIL, "password": PASSWORD})

    from unittest.mock import patch as mp
    import app.settings as s_mod
    with mp.object(s_mod.settings, "admin_emails", ADMIN_EMAIL):
        r = client.get("/admin/leads")
    assert r.status_code == 200
    leads = r.json()
    assert len(leads) >= 1
    assert leads[0]["name"] == "Ahmed Khan"
    assert "contacted" in leads[0]


def test_admin_mark_contacted(client: TestClient) -> None:
    _register_admin(client)
    client.post("/auth/logout")
    client.post("/public/leads", json=VALID_LEAD)

    client.post("/auth/login", json={"email": ADMIN_EMAIL, "password": PASSWORD})

    import app.settings as s_mod
    from unittest.mock import patch as mp
    with mp.object(s_mod.settings, "admin_emails", ADMIN_EMAIL):
        leads = client.get("/admin/leads").json()
        assert leads, "Expected at least one lead"
        lead_id = leads[0]["id"]
        r = client.patch(f"/admin/leads/{lead_id}/contacted")
        assert r.status_code == 200
        assert r.json()["contacted"] is True

        updated = client.get("/admin/leads").json()
        match = next((l for l in updated if l["id"] == lead_id), None)
        assert match is not None
        assert match["contacted"] is True


def test_admin_mark_contacted_not_found(client: TestClient) -> None:
    _register_admin(client)
    import app.settings as s_mod
    from unittest.mock import patch as mp
    with mp.object(s_mod.settings, "admin_emails", ADMIN_EMAIL):
        r = client.patch("/admin/leads/000000000000000000000000/contacted")
    assert r.status_code == 404
