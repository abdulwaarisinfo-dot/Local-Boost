from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException

from app.auth_utils import get_current_user
from app.models.business import Business
from app.models.user import User
from app.schemas.business import BusinessIn, BusinessResponse

router = APIRouter(prefix="/businesses", tags=["businesses"])

MAX_PER_USER = 5


def _to_response(biz: Business) -> BusinessResponse:
    return BusinessResponse(
        id=str(biz.id),
        owner_id=str(biz.owner_id),
        name=biz.name,
        category=biz.category,
        address=biz.address,
        city=biz.city,
        country=biz.country,
        phone=biz.phone,
        website=biz.website,
        google_maps_url=biz.google_maps_url,
        google_review_url=biz.google_review_url,
        services=biz.services,
        service_area=biz.service_area,
        created_at=biz.created_at,
        updated_at=biz.updated_at,
    )


async def _get_owned(biz_id: str, user: User) -> Business:
    try:
        biz = await Business.get(biz_id)
    except Exception:
        raise HTTPException(status_code=404, detail="Not found")
    if biz is None or biz.owner_id != user.id:
        raise HTTPException(status_code=404, detail="Not found")
    return biz


@router.post("", status_code=201)
async def create_business(
    data: BusinessIn, current_user: User = Depends(get_current_user)
) -> BusinessResponse:
    count = await Business.find(Business.owner_id == current_user.id).count()
    if count >= MAX_PER_USER:
        raise HTTPException(status_code=400, detail="Maximum 5 businesses per user")
    biz = Business(owner_id=current_user.id, **data.model_dump())
    await biz.insert()
    return _to_response(biz)


@router.get("")
async def list_businesses(
    current_user: User = Depends(get_current_user),
) -> list[BusinessResponse]:
    businesses = await Business.find(Business.owner_id == current_user.id).to_list()
    return [_to_response(b) for b in businesses]


@router.get("/{biz_id}")
async def get_business(
    biz_id: str, current_user: User = Depends(get_current_user)
) -> BusinessResponse:
    return _to_response(await _get_owned(biz_id, current_user))


@router.put("/{biz_id}")
async def update_business(
    biz_id: str,
    data: BusinessIn,
    current_user: User = Depends(get_current_user),
) -> BusinessResponse:
    biz = await _get_owned(biz_id, current_user)
    for field, value in data.model_dump().items():
        setattr(biz, field, value)
    biz.updated_at = datetime.now(timezone.utc)
    await biz.save()
    return _to_response(biz)
