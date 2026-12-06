from fastapi import APIRouter, Depends, HTTPException, Response

from app.auth_utils import (
    COOKIE_NAME,
    create_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest, UserResponse
from app.settings import settings

router = APIRouter(prefix="/auth", tags=["auth"])


def _set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.environment == "production",
        max_age=settings.jwt_expiry_hours * 3600,
    )


@router.post("/register", status_code=201)
async def register(data: RegisterRequest, response: Response) -> UserResponse:
    if await User.find_one(User.email == data.email.lower()):
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(email=data.email.lower(), password_hash=hash_password(data.password))
    await user.insert()
    _set_session_cookie(response, create_token(str(user.id)))
    return UserResponse(id=str(user.id), email=user.email, created_at=user.created_at)


@router.post("/login")
async def login(data: LoginRequest, response: Response) -> UserResponse:
    user = await User.find_one(User.email == data.email.lower())
    if user is None or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    _set_session_cookie(response, create_token(str(user.id)))
    return UserResponse(id=str(user.id), email=user.email, created_at=user.created_at)


@router.post("/logout")
async def logout(response: Response) -> dict[str, str]:
    response.delete_cookie(COOKIE_NAME)
    return {"message": "Logged out"}


@router.get("/me")
async def me(current_user: User = Depends(get_current_user)) -> UserResponse:
    return UserResponse(
        id=str(current_user.id),
        email=current_user.email,
        created_at=current_user.created_at,
    )
