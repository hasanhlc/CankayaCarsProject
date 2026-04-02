from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import User, RideRequest, RideStatusEnum
from schemas import RideRequestCreate, RideRequestResponse
from auth import get_current_user

router = APIRouter(prefix="/rides", tags=["Sürüş Talepleri"])


def ride_to_response(ride: RideRequest, db: Session) -> dict:
    """RideRequest objesini response dict'e çevir"""
    user = db.query(User).filter(User.id == ride.user_id).first()
    driver = db.query(User).filter(User.id == ride.driver_id).first() if ride.driver_id else None
    return {
        "id": ride.id,
        "user_id": ride.user_id,
        "driver_id": ride.driver_id,
        "pickup_lat": ride.pickup_lat,
        "pickup_lng": ride.pickup_lng,
        "dropoff_lat": ride.dropoff_lat,
        "dropoff_lng": ride.dropoff_lng,
        "status": ride.status,
        "created_at": ride.created_at,
        "updated_at": ride.updated_at,
        "user_name": user.name if user else None,
        "driver_name": driver.name if driver else None,
    }


@router.post("/", response_model=RideRequestResponse, status_code=status.HTTP_201_CREATED)
async def create_ride_request(
    ride_data: RideRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Yeni sürüş talebi oluştur (sadece user rolündeki kullanıcılar)"""
    if current_user.role != "user":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Sadece yolcular sürüş talebi oluşturabilir"
        )

    # Aktif bir talebi var mı kontrol et
    active_ride = db.query(RideRequest).filter(
        RideRequest.user_id == current_user.id,
        RideRequest.status.in_([RideStatusEnum.pending.value, RideStatusEnum.accepted.value])
    ).first()
    if active_ride:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Zaten aktif bir sürüş talebiniz bulunmaktadır"
        )

    new_ride = RideRequest(
        user_id=current_user.id,
        pickup_lat=ride_data.pickup_lat,
        pickup_lng=ride_data.pickup_lng,
        dropoff_lat=ride_data.dropoff_lat,
        dropoff_lng=ride_data.dropoff_lng,
        status=RideStatusEnum.pending.value,
    )
    db.add(new_ride)
    db.commit()
    db.refresh(new_ride)
    return ride_to_response(new_ride, db)


@router.get("/pending", response_model=list[RideRequestResponse])
async def get_pending_rides(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Bekleyen sürüş taleplerini listele (sadece online sürücüler)"""
    if current_user.role != "driver":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bu özellik sadece sürücüler için geçerlidir"
        )
    if not current_user.is_driver_online:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Talepleri görmek için online olmanız gerekmektedir"
        )

    pending_rides = db.query(RideRequest).filter(
        RideRequest.status == RideStatusEnum.pending.value
    ).order_by(RideRequest.created_at.desc()).all()

    return [ride_to_response(r, db) for r in pending_rides]


@router.put("/{ride_id}/accept", response_model=RideRequestResponse)
async def accept_ride(
    ride_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Sürüş talebini kabul et (sadece sürücüler)"""
    if current_user.role != "driver":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bu özellik sadece sürücüler için geçerlidir"
        )

    ride = db.query(RideRequest).filter(RideRequest.id == ride_id).first()
    if not ride:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sürüş talebi bulunamadı"
        )

    if ride.status != RideStatusEnum.pending.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Bu talep zaten işlenmiş"
        )

    ride.status = RideStatusEnum.accepted.value
    ride.driver_id = current_user.id
    db.commit()
    db.refresh(ride)
    return ride_to_response(ride, db)


@router.put("/{ride_id}/reject", response_model=RideRequestResponse)
async def reject_ride(
    ride_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Sürüş talebini reddet (sadece sürücüler)"""
    if current_user.role != "driver":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bu özellik sadece sürücüler için geçerlidir"
        )

    ride = db.query(RideRequest).filter(RideRequest.id == ride_id).first()
    if not ride:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sürüş talebi bulunamadı"
        )

    if ride.status != RideStatusEnum.pending.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Bu talep zaten işlenmiş"
        )

    ride.status = RideStatusEnum.rejected.value
    ride.driver_id = current_user.id
    db.commit()
    db.refresh(ride)
    return ride_to_response(ride, db)


@router.get("/my", response_model=list[RideRequestResponse])
async def get_my_rides(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Kullanıcının kendi sürüş taleplerini listele"""
    if current_user.role == "driver":
        rides = db.query(RideRequest).filter(
            RideRequest.driver_id == current_user.id
        ).order_by(RideRequest.created_at.desc()).limit(20).all()
    else:
        rides = db.query(RideRequest).filter(
            RideRequest.user_id == current_user.id
        ).order_by(RideRequest.created_at.desc()).limit(20).all()

    return [ride_to_response(r, db) for r in rides]


@router.put("/{ride_id}/cancel", response_model=RideRequestResponse)
async def cancel_ride(
    ride_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Sürüş talebini iptal et (sadece talebi oluşturan yolcu)"""
    ride = db.query(RideRequest).filter(RideRequest.id == ride_id).first()
    if not ride:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sürüş talebi bulunamadı"
        )

    if ride.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bu talebi iptal etme yetkiniz yok"
        )

    if ride.status not in [RideStatusEnum.pending.value, RideStatusEnum.accepted.value]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Bu talep iptal edilemez"
        )

    ride.status = RideStatusEnum.cancelled.value
    db.commit()
    db.refresh(ride)
    return ride_to_response(ride, db)


@router.put("/{ride_id}/complete", response_model=RideRequestResponse)
async def complete_ride(
    ride_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Sürüşü tamamla (sadece sürücü)"""
    if current_user.role != "driver":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bu özellik sadece sürücüler için geçerlidir"
        )

    ride = db.query(RideRequest).filter(RideRequest.id == ride_id).first()
    if not ride:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sürüş talebi bulunamadı"
        )

    if ride.driver_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bu sürüşü tamamlama yetkiniz yok"
        )

    if ride.status != RideStatusEnum.accepted.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Sadece kabul edilmiş sürüşler tamamlanabilir"
        )

    ride.status = RideStatusEnum.completed.value
    db.commit()
    db.refresh(ride)
    return ride_to_response(ride, db)
