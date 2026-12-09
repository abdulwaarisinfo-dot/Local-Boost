from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.auth_utils import get_current_user
from app.limiter import limiter
from app.models.lead import Lead
from app.models.user import User
from app.schemas.lead import LeadIn, LeadOut
from app.settings import settings

router = APIRouter(tags=["leads"])


def _to_out(lead: Lead) -> LeadOut:
    return LeadOut(
        id=str(lead.id),
        name=lead.name,
        business_name=lead.business_name,
        phone=lead.phone,
        email=lead.email,
        city=lead.city,
        category=lead.category,
        message=lead.message,
        contacted=lead.contacted,
        created_at=lead.created_at.isoformat(),
    )


@router.post("/public/leads", status_code=status.HTTP_200_OK)
@limiter.limit("5/hour")
async def submit_lead(request: Request, data: LeadIn) -> dict:
    if data.website:  # honeypot: silently succeed without storing
        return {"message": "Thank you! We'll be in touch."}

    lead = Lead(
        name=data.name,
        business_name=data.business_name,
        phone=data.phone.strip() if data.phone else None,
        email=str(data.email) if data.email else None,
        city=data.city.strip() if data.city else None,
        category=data.category,
        message=data.message.strip() if data.message else None,
        consent=data.consent,
    )
    await lead.insert()
    return {"message": "Thank you! We'll be in touch."}


def _require_admin(current_user: User = Depends(get_current_user)) -> User:
    admin_emails = [e.strip() for e in settings.admin_emails.split(",") if e.strip()]
    if current_user.email not in admin_emails:
        raise HTTPException(status_code=403, detail="Forbidden")
    return current_user


@router.get("/admin/leads", response_model=list[LeadOut])
async def list_leads(_: User = Depends(_require_admin)) -> list[LeadOut]:
    leads = await Lead.find_all().sort(-Lead.created_at).to_list()
    return [_to_out(lead) for lead in leads]


@router.patch("/admin/leads/{lead_id}/contacted", status_code=status.HTTP_200_OK)
async def mark_contacted(lead_id: str, _: User = Depends(_require_admin)) -> dict:
    lead = await Lead.get(lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Not found")
    lead.contacted = True
    await lead.save()
    return {"id": lead_id, "contacted": True}
