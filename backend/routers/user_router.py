from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import User
from schemas import UserProfile, UserUpdate, LocationUpdate, OnlineStatusUpdate
from auth import get_current_user

router = APIRouter(prefix="/users", tags=["Kullanıcılar"])


@router.get("/me", response_model=UserProfile)
async def get_profile(current_user: User = Depends(get_current_user)):
    """Kendi profil bilgilerini getir"""
    return current_user


@router.put("/me", response_model=UserProfile)
async def update_profile(
    update_data: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Profil güncelle (rol seçimi dahil)"""
    if update_data.role is not None:
        if update_data.role not in ["none", "user", "driver"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Geçersiz rol. 'user' veya 'driver' seçiniz."
            )
        current_user.role = update_data.role
        # Rol değiştiğinde online durumunu sıfırla
        if update_data.role != "driver":
            current_user.is_driver_online = False

    db.commit()
    db.refresh(current_user)
    return current_user


@router.put("/me/location", response_model=UserProfile)
async def update_location(
    location: LocationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Konum güncelle"""
    current_user.latitude = location.latitude
    current_user.longitude = location.longitude
    db.commit()
    db.refresh(current_user)
    return current_user


@router.put("/me/online", response_model=UserProfile)
async def update_online_status(
    status_update: OnlineStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Sürücü online/offline durumunu değiştir"""
    if current_user.role != "driver":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bu özellik sadece sürücüler için geçerlidir"
        )
    current_user.is_driver_online = status_update.is_online
    db.commit()
    db.refresh(current_user)
    return current_user


@router.get("/drivers/online", response_model=list[UserProfile])
async def get_online_drivers(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Online sürücüleri listele"""
    drivers = db.query(User).filter(
        User.role == "driver",
        User.is_driver_online == True
    ).all()
    return drivers
