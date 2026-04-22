from pydantic import BaseModel
from typing import Optional
from datetime import datetime


# ── Auth Şemaları ──────────────────────────────────────

class UserCreate(BaseModel):
    name: str
    email: str
    password: str


class UserLogin(BaseModel):
    name: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str


# ── Kullanıcı Şemaları ────────────────────────────────

class UserProfile(BaseModel):
    id: int
    name: str
    email: str
    role: str
    is_driver_online: bool
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    role: Optional[str] = None


class LocationUpdate(BaseModel):
    latitude: float
    longitude: float


class OnlineStatusUpdate(BaseModel):
    is_online: bool


# ── Sürüş Talebi Şemaları ─────────────────────────────

class RideRequestCreate(BaseModel):
    pickup_lat: float
    pickup_lng: float
    dropoff_lat: float
    dropoff_lng: float


class RideRequestResponse(BaseModel):
    id: int
    user_id: int
    driver_id: Optional[int] = None
    pickup_lat: float
    pickup_lng: float
    dropoff_lat: float
    dropoff_lng: float
    status: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    user_name: Optional[str] = None
    driver_name: Optional[str] = None

    class Config:
        from_attributes = True
