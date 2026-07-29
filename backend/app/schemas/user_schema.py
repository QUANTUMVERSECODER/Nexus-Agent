from __future__ import annotations

from pydantic import BaseModel, EmailStr


class UserCreate(BaseModel):
    email: EmailStr
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    email: str
    name: str | None = None
    picture: str | None = None
    is_premium: bool = False
    is_admin: bool = False

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse | None = None


class RedeemCouponRequest(BaseModel):
    code: str


class GoogleLoginRequest(BaseModel):
    email: EmailStr
    name: str | None = None
    picture: str | None = None
    token: str | None = None
