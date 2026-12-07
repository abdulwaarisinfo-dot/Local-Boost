"""
Item 9: guard against the frontend and backend allowed Google review hosts
diverging.  If the sets differ, this test fails and forces both to be
updated together.

Frontend list lives in: frontend/components/BusinessForm.tsx (ALLOWED_REVIEW_HOSTS)
Backend list lives in:  backend/app/schemas/business.py (_ALLOWED_REVIEW_HOSTS)
"""

import pathlib
import re

from app.schemas.business import _ALLOWED_REVIEW_HOSTS


def _frontend_hosts() -> set[str]:
    tsx = (
        pathlib.Path(__file__).parents[2]
        / "frontend"
        / "components"
        / "BusinessForm.tsx"
    )
    text = tsx.read_text()
    # Match the ALLOWED_REVIEW_HOSTS array literal inside the component
    m = re.search(
        r"ALLOWED_REVIEW_HOSTS\s*=\s*\[(.*?)\]",
        text,
        re.DOTALL,
    )
    assert m, "Could not find ALLOWED_REVIEW_HOSTS in BusinessForm.tsx"
    return set(re.findall(r'"([^"]+)"', m.group(1)))


def test_allowed_review_hosts_match_frontend() -> None:
    backend = _ALLOWED_REVIEW_HOSTS
    frontend = _frontend_hosts()
    assert frontend == backend, (
        f"Frontend and backend allowed Google review hosts are out of sync.\n"
        f"  Frontend only: {frontend - backend}\n"
        f"  Backend only:  {backend - frontend}\n"
        "Update both lists to match."
    )
