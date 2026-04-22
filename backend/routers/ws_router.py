"""
WebSocket router — tüm gerçek zamanlı iletişimi bu endpoint yönetir.

Bağlantı URL'i:
    ws://<host>:8000/ws/<jwt_token>

Gelen mesaj formatı (JSON):
    { "type": "<eylem>", ...ek_alanlar }

Gönderilen mesaj formatı (JSON):
    { "type": "<olay>", ...veri_alanları }
"""

from __future__ import annotations

import logging

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from auth import SECRET_KEY, ALGORITHM
from database import SessionLocal
from models import RideRequest, RideStatusEnum, User
from ws_manager import manager

logger = logging.getLogger(__name__)

router = APIRouter(tags=["WebSocket"])


# ── Yardımcı Fonksiyonlar ─────────────────────────────────────────────────────


def get_db() -> Session:
    """WS handler içinde kullanılacak DB oturumu döndürür."""
    return SessionLocal()


def _authenticate_token(token: str, db: Session) -> User | None:
    """JWT token'ı doğrula ve kullanıcıyı döndür. Geçersizse None."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        sub = payload.get("sub")
        if sub is None:
            return None
        user_id = int(sub)
    except (JWTError, ValueError):
        return None

    return db.query(User).filter(User.id == user_id).first()


def _ride_to_dict(ride: RideRequest, db: Session) -> dict:
    """RideRequest → JSON-serileştirilebilir dict."""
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
        "created_at": ride.created_at.isoformat() if ride.created_at else None,
        "updated_at": ride.updated_at.isoformat() if ride.updated_at else None,
        "user_name": user.name if user else None,
        "driver_name": driver.name if driver else None,
    }


def _online_driver_ids(db: Session) -> list[int]:
    """DB'deki online sürücülerin ID listesi."""
    drivers = db.query(User).filter(
        User.role == "driver",
        User.is_driver_online == True,
    ).all()
    return [d.id for d in drivers]


# ── Mesaj Handler'lar ─────────────────────────────────────────────────────────


async def handle_ping(websocket: WebSocket, _data: dict, _user: User, _db: Session) -> None:
    await websocket.send_json({"type": "pong"})


async def handle_location_update(
    websocket: WebSocket, data: dict, user: User, db: Session
) -> None:
    """Kullanıcının konumunu veritabanında güncelle."""
    lat = data.get("latitude")
    lng = data.get("longitude")
    if lat is None or lng is None:
        await websocket.send_json({"type": "error", "detail": "latitude/longitude gerekli"})
        return
    user.latitude = lat
    user.longitude = lng
    db.commit()

    # Eğer sürücü aktif bir sürüşteyse, yolcuya konumunu gönder
    if user.role == "driver":
        active_ride = db.query(RideRequest).filter(
            RideRequest.driver_id == user.id,
            RideRequest.status.in_([
                RideStatusEnum.accepted.value,
                RideStatusEnum.picked_up.value,
                RideStatusEnum.in_progress.value
            ])
        ).first()

        if active_ride:
            await manager.send_to(
                active_ride.user_id,
                {
                    "type": "driver_location_update",
                    "latitude": lat,
                    "longitude": lng,
                }
            )


async def handle_toggle_online(
    websocket: WebSocket, data: dict, user: User, db: Session
) -> None:
    """Sürücünün online/offline durumunu değiştir."""
    if user.role != "driver":
        await websocket.send_json({"type": "error", "detail": "Sadece sürücüler için"})
        return

    is_online: bool = bool(data.get("is_online", False))
    user.is_driver_online = is_online
    db.commit()
    db.refresh(user)

    response: dict = {"type": "online_status_updated", "is_driver_online": is_online}

    # Online olan sürücüye mevcut bekleyen talepleri gönder
    if is_online:
        pending = db.query(RideRequest).filter(
            RideRequest.status == RideStatusEnum.pending.value
        ).order_by(RideRequest.created_at.desc()).all()
        response["pending_rides"] = [_ride_to_dict(r, db) for r in pending]

    await websocket.send_json(response)


async def handle_ride_request(
    websocket: WebSocket, data: dict, user: User, db: Session
) -> None:
    """Yeni sürüş talebi oluştur ve online sürücülere bildir."""
    if user.role != "user":
        await websocket.send_json({"type": "error", "detail": "Sadece yolcular talep oluşturabilir"})
        return

    # Aktif talep kontrolü
    active = db.query(RideRequest).filter(
        RideRequest.user_id == user.id,
        RideRequest.status.in_([RideStatusEnum.pending.value, RideStatusEnum.accepted.value]),
    ).first()
    if active:
        await websocket.send_json({
            "type": "error",
            "detail": "Zaten aktif bir sürüş talebiniz var",
        })
        return

    for field in ("pickup_lat", "pickup_lng", "dropoff_lat", "dropoff_lng"):
        if data.get(field) is None:
            await websocket.send_json({"type": "error", "detail": f"{field} gerekli"})
            return

    ride = RideRequest(
        user_id=user.id,
        pickup_lat=data["pickup_lat"],
        pickup_lng=data["pickup_lng"],
        dropoff_lat=data["dropoff_lat"],
        dropoff_lng=data["dropoff_lng"],
        status=RideStatusEnum.pending.value,
    )
    db.add(ride)
    db.commit()
    db.refresh(ride)

    ride_dict = _ride_to_dict(ride, db)

    # Yolcuya onay gönder
    await websocket.send_json({"type": "ride_created", "ride": ride_dict})

    # Online sürücülere bildir
    driver_ids = _online_driver_ids(db)
    await manager.broadcast_to_drivers({"type": "ride_new", "ride": ride_dict}, driver_ids)


async def handle_accept_ride(
    websocket: WebSocket, data: dict, user: User, db: Session
) -> None:
    """Sürücü sürüş talebini kabul et."""
    if user.role != "driver":
        await websocket.send_json({"type": "error", "detail": "Sadece sürücüler kabul edebilir"})
        return

    ride_id = data.get("ride_id")
    if not ride_id:
        await websocket.send_json({"type": "error", "detail": "ride_id gerekli"})
        return

    ride = db.query(RideRequest).filter(RideRequest.id == ride_id).first()
    if not ride:
        await websocket.send_json({"type": "error", "detail": "Talep bulunamadı"})
        return
    if ride.status != RideStatusEnum.pending.value:
        await websocket.send_json({"type": "error", "detail": "Bu talep zaten işlenmiş"})
        return

    ride.status = RideStatusEnum.accepted.value
    ride.driver_id = user.id
    db.commit()
    db.refresh(ride)

    ride_dict = _ride_to_dict(ride, db)

    # Sürücüye onay
    await websocket.send_json({"type": "ride_accepted_ack", "ride": ride_dict})

    # Yolcuya bildirim
    await manager.send_to(ride.user_id, {"type": "ride_accepted", "ride": ride_dict})

    # Diğer sürücülere bu talebi listeden çıkar
    driver_ids = [did for did in _online_driver_ids(db) if did != user.id]
    await manager.broadcast_to_drivers({"type": "ride_taken", "ride_id": ride_id}, driver_ids)


async def handle_reject_ride(
    websocket: WebSocket, data: dict, user: User, db: Session
) -> None:
    """Sürücü sürüş talebini reddet."""
    if user.role != "driver":
        await websocket.send_json({"type": "error", "detail": "Sadece sürücüler reddedebilir"})
        return

    ride_id = data.get("ride_id")
    if not ride_id:
        await websocket.send_json({"type": "error", "detail": "ride_id gerekli"})
        return

    ride = db.query(RideRequest).filter(RideRequest.id == ride_id).first()
    if not ride:
        await websocket.send_json({"type": "error", "detail": "Talep bulunamadı"})
        return
    if ride.status != RideStatusEnum.pending.value:
        await websocket.send_json({"type": "error", "detail": "Bu talep zaten işlenmiş"})
        return

    ride.status = RideStatusEnum.rejected.value
    ride.driver_id = user.id
    db.commit()
    db.refresh(ride)

    ride_dict = _ride_to_dict(ride, db)

    # Sürücüye onay
    await websocket.send_json({"type": "ride_rejected_ack", "ride": ride_dict})

    # Yolcuya bildirim
    await manager.send_to(ride.user_id, {"type": "ride_rejected", "ride": ride_dict})


async def handle_confirm_pickup(
    websocket: WebSocket, data: dict, user: User, db: Session
) -> None:
    """Yolcu sürücünün pick up'ını onayla ve yolculuğu başlat."""
    if user.role != "user":
        await websocket.send_json({"type": "error", "detail": "Sadece yolcular onaylayabilir"})
        return

    ride_id = data.get("ride_id")
    if not ride_id:
        await websocket.send_json({"type": "error", "detail": "ride_id gerekli"})
        return

    ride = db.query(RideRequest).filter(RideRequest.id == ride_id).first()
    if not ride:
        await websocket.send_json({"type": "error", "detail": "Talep bulunamadı"})
        return
    if ride.user_id != user.id:
        await websocket.send_json({"type": "error", "detail": "Bu sürüşü onaylama yetkiniz yok"})
        return
    if ride.status != RideStatusEnum.picked_up.value:
        await websocket.send_json({"type": "error", "detail": "Sadece sürücü yolcuyu aldığını işaretledikten sonra onaylanabilir"})
        return

    ride.status = RideStatusEnum.in_progress.value
    db.commit()
    db.refresh(ride)

    ride_dict = _ride_to_dict(ride, db)

    # Yolcuya onay
    await websocket.send_json({"type": "pickup_confirmed_ack", "ride": ride_dict})

    # Sürücüye bildirim
    if ride.driver_id:
        await manager.send_to(ride.driver_id, {"type": "ride_in_progress", "ride": ride_dict})


async def handle_cancel_ride(
    websocket: WebSocket, data: dict, user: User, db: Session
) -> None:
    """Yolcu sürüş talebini iptal et."""
    ride_id = data.get("ride_id")
    if not ride_id:
        await websocket.send_json({"type": "error", "detail": "ride_id gerekli"})
        return

    ride = db.query(RideRequest).filter(RideRequest.id == ride_id).first()
    if not ride:
        await websocket.send_json({"type": "error", "detail": "Talep bulunamadı"})
        return
    if ride.user_id != user.id:
        await websocket.send_json({"type": "error", "detail": "Bu talebi iptal etme yetkiniz yok"})
        return
    if ride.status not in [RideStatusEnum.pending.value, RideStatusEnum.accepted.value]:
        await websocket.send_json({"type": "error", "detail": "Bu talep iptal edilemez"})
        return

    old_driver_id = ride.driver_id
    ride.status = RideStatusEnum.cancelled.value
    db.commit()
    db.refresh(ride)

    ride_dict = _ride_to_dict(ride, db)

    # Yolcuya onay
    await websocket.send_json({"type": "ride_cancelled_ack", "ride": ride_dict})

    # Sürücüye bildirim (eğer kabul edilmişse)
    if old_driver_id:
        await manager.send_to(old_driver_id, {"type": "ride_cancelled", "ride": ride_dict})
    else:
        # Pending iken iptal — tüm online sürücülere bildir
        driver_ids = _online_driver_ids(db)
        await manager.broadcast_to_drivers(
            {"type": "ride_cancelled", "ride_id": ride_id}, driver_ids
        )


async def handle_complete_ride(
    websocket: WebSocket, data: dict, user: User, db: Session
) -> None:
    """Sürücü sürüşü tamamla."""
    if user.role != "driver":
        await websocket.send_json({"type": "error", "detail": "Sadece sürücüler tamamlayabilir"})
        return

    ride_id = data.get("ride_id")
    if not ride_id:
        await websocket.send_json({"type": "error", "detail": "ride_id gerekli"})
        return

    ride = db.query(RideRequest).filter(RideRequest.id == ride_id).first()
    if not ride:
        await websocket.send_json({"type": "error", "detail": "Talep bulunamadı"})
        return
    if ride.driver_id != user.id:
        await websocket.send_json({"type": "error", "detail": "Bu sürüşü tamamlama yetkiniz yok"})
        return
    if ride.status not in [RideStatusEnum.accepted.value, RideStatusEnum.picked_up.value, RideStatusEnum.in_progress.value]:
        await websocket.send_json({"type": "error", "detail": "Sadece aktif sürüşler tamamlanabilir"})
        return

    ride.status = RideStatusEnum.completed.value
    db.commit()
    db.refresh(ride)

    ride_dict = _ride_to_dict(ride, db)

    # Sürücüye onay
    await websocket.send_json({"type": "ride_completed_ack", "ride": ride_dict})

    # Yolcuya bildirim
    await manager.send_to(ride.user_id, {"type": "ride_completed", "ride": ride_dict})


async def handle_pickup_passenger(
    websocket: WebSocket, data: dict, user: User, db: Session
) -> None:
    """Sürücdü yolcuyu aldığını bildir."""
    if user.role != "driver":
        await websocket.send_json({"type": "error", "detail": "Sadece sürücdüler kullanabilir"})
        return

    ride_id = data.get("ride_id")
    if not ride_id:
        await websocket.send_json({"type": "error", "detail": "ride_id gerekli"})
        return

    ride = db.query(RideRequest).filter(RideRequest.id == ride_id).first()
    if not ride:
        await websocket.send_json({"type": "error", "detail": "Talep bulunamadı"})
        return
    if ride.driver_id != user.id:
        await websocket.send_json({"type": "error", "detail": "Bu sürüşü güncelleme yetkiniz yok"})
        return
    if ride.status != RideStatusEnum.accepted.value:
        await websocket.send_json({"type": "error", "detail": "Sadece kabul edilmiş sürüşlerde yolcu alınabilir"})
        return

    ride.status = RideStatusEnum.picked_up.value
    db.commit()
    db.refresh(ride)

    ride_dict = _ride_to_dict(ride, db)

    # Sürücdüe onay
    await websocket.send_json({"type": "passenger_picked_up_ack", "ride": ride_dict})

    # Yolcuya bildirim — sürücdü seni aldı!
    await manager.send_to(ride.user_id, {"type": "passenger_picked_up", "ride": ride_dict})


async def handle_get_my_rides(
    websocket: WebSocket, _data: dict, user: User, db: Session
) -> None:
    """Kullanıcının son 20 sürüşünü gönder."""
    if user.role == "driver":
        rides = db.query(RideRequest).filter(
            RideRequest.driver_id == user.id
        ).order_by(RideRequest.created_at.desc()).limit(20).all()
    else:
        rides = db.query(RideRequest).filter(
            RideRequest.user_id == user.id
        ).order_by(RideRequest.created_at.desc()).limit(20).all()

    await websocket.send_json({
        "type": "my_rides",
        "rides": [_ride_to_dict(r, db) for r in rides],
    })


# ── Dispatch Tablosu ──────────────────────────────────────────────────────────


HANDLERS = {
    "ping": handle_ping,
    "location_update": handle_location_update,
    "toggle_online": handle_toggle_online,
    "ride_request": handle_ride_request,
    "accept_ride": handle_accept_ride,
    "reject_ride": handle_reject_ride,
    "cancel_ride": handle_cancel_ride,
    "complete_ride": handle_complete_ride,
    "pickup_passenger": handle_pickup_passenger,
    "confirm_pickup": handle_confirm_pickup,
    "get_my_rides": handle_get_my_rides,
}


# ── Ana WebSocket Endpoint ────────────────────────────────────────────────────


@router.websocket("/ws/{token}")
async def websocket_endpoint(websocket: WebSocket, token: str) -> None:
    """
    Kalıcı WebSocket bağlantısı.

    URL Parametresi:
        token — JWT access token (Bearer prefix olmadan)
    """
    db = get_db()
    try:
        # Kimlik doğrulama
        user = _authenticate_token(token, db)
        if user is None:
            await websocket.close(code=4001, reason="Geçersiz token")
            return

        user_id = user.id
        await manager.connect(user_id, websocket)

        # Bağlantı onayı gönder
        await websocket.send_json({
            "type": "connected",
            "user_id": user_id,
            "role": user.role,
        })

        # Mesaj döngüsü
        while True:
            try:
                data = await websocket.receive_json()
            except Exception:
                break  # Bağlantı kapandı

            msg_type = data.get("type")
            handler = HANDLERS.get(msg_type)

            if handler is None:
                await websocket.send_json({
                    "type": "error",
                    "detail": f"Bilinmeyen mesaj tipi: {msg_type}",
                })
                continue

            # DB oturumunu tazele (her mesajda güncel veri)
            db.close()
            db = get_db()

            # Kullanıcı nesnesini de tazele
            user = db.query(User).filter(User.id == user_id).first()
            if user is None:
                break

            try:
                await handler(websocket, data, user, db)
            except Exception as exc:
                logger.exception("Handler hatası type=%s user=%s: %s", msg_type, user_id, exc)
                try:
                    await websocket.send_json({
                        "type": "error",
                        "detail": "Sunucu hatası oluştu",
                    })
                except Exception:
                    break

    except WebSocketDisconnect:
        logger.info("WS bağlantısı kesildi: user_id=%s", user.id if user else "?")
    finally:
        if "user_id" in dir():
            await manager.disconnect(user_id)
        db.close()
