from sqlalchemy import Column, Integer, String, Boolean, Float, DateTime, ForeignKey, Enum as SQLEnum
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
import enum

from database import Base


class RoleEnum(str, enum.Enum):
    none = "none"
    user = "user"
    driver = "driver"


class RideStatusEnum(str, enum.Enum):
    pending = "pending"
    accepted = "accepted"
    picked_up = "picked_up"      # Sürücü yolcuyu aldı
    in_progress = "in_progress"  # Yolculuk başladı (ikisi de onayladı)
    rejected = "rejected"
    completed = "completed"
    cancelled = "cancelled"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default=RoleEnum.none.value)
    is_driver_online = Column(Boolean, default=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    # İlişkiler
    ride_requests_as_user = relationship(
        "RideRequest",
        foreign_keys="RideRequest.user_id",
        back_populates="user"
    )
    ride_requests_as_driver = relationship(
        "RideRequest",
        foreign_keys="RideRequest.driver_id",
        back_populates="driver"
    )


class RideRequest(Base):
    __tablename__ = "ride_requests"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    driver_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    pickup_lat = Column(Float, nullable=False)
    pickup_lng = Column(Float, nullable=False)
    dropoff_lat = Column(Float, nullable=False)
    dropoff_lng = Column(Float, nullable=False)
    status = Column(String, default=RideStatusEnum.pending.value)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # İlişkiler
    user = relationship("User", foreign_keys=[user_id], back_populates="ride_requests_as_user")
    driver = relationship("User", foreign_keys=[driver_id], back_populates="ride_requests_as_driver")
