from datetime import datetime, timedelta, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from fastapi import Cookie, HTTPException

from app.settings import settings

_ph = PasswordHasher()
COOKIE_NAME = "session"


def hash_password(password: str) -> str:
    return _ph.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    try:
        _ph.verify(hashed, plain)
        return True
    except (VerifyMismatchError, InvalidHashError, VerificationError):
        return False


def create_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(hours=settings.jwt_expiry_hours),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm="HS256")


async def get_current_user(session: str | None = Cookie(default=None, alias=COOKIE_NAME)):  # type: ignore[return]
    if session is None:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(session, settings.jwt_secret, algorithms=["HS256"])
        user_id: str = payload.get("sub", "")
        if not user_id:
            raise ValueError
    except (jwt.PyJWTError, ValueError):
        raise HTTPException(status_code=401, detail="Invalid token")

    from app.models.user import User

    user = await User.get(user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user
