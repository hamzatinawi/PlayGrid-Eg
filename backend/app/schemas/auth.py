from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class UserRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=6, max_length=128)
    phone: str = Field(default="", max_length=32)
    city: str = Field(default="Cairo", max_length=80)
    shipping_address: str = Field(default="Cairo, Egypt", max_length=500)


class UserLoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=1, max_length=128)


class DemoLoginRequest(BaseModel):
    persona: str = Field(default="customer", min_length=2, max_length=150)


class UserProfileResponse(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    phone: str
    city: str
    shipping_address: str
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserProfileResponse


class UserSummaryResponse(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    city: str
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
