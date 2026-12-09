from typing import Optional

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator


class LeadIn(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    business_name: str = Field(min_length=1, max_length=100)
    phone: Optional[str] = Field(None, max_length=30)
    email: Optional[EmailStr] = None
    city: Optional[str] = Field(None, max_length=100)
    category: Optional[str] = None
    message: Optional[str] = Field(None, max_length=1000)
    consent: bool
    website: str = ""  # honeypot — must stay blank; bots fill it, humans don't

    @model_validator(mode="after")
    def _require_contact(self) -> "LeadIn":
        if not self.phone and not self.email:
            raise ValueError("At least one of phone or email is required")
        return self

    @field_validator("consent")
    @classmethod
    def _consent_required(cls, v: bool) -> bool:
        if not v:
            raise ValueError("Consent is required")
        return v

    @field_validator("name", "business_name", mode="before")
    @classmethod
    def _strip(cls, v: object) -> object:
        return v.strip() if isinstance(v, str) else v


class LeadOut(BaseModel):
    id: str
    name: str
    business_name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    city: Optional[str] = None
    category: Optional[str] = None
    message: Optional[str] = None
    contacted: bool
    created_at: str
