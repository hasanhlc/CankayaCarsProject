"""
WebSocket bağlantı yöneticisi.

Her bağlı kullanıcının WebSocket bağlantısını saklar ve hedefli
/ toplu mesaj gönderimine olanak tanır.
"""

from __future__ import annotations

import asyncio
import logging
from typing import Any

from fastapi import WebSocket

logger = logging.getLogger(__name__)


class ConnectionManager:
    """Tüm aktif WS bağlantılarını yöneten singleton-benzeri yönetici."""

    def __init__(self) -> None:
        # user_id → WebSocket
        self._connections: dict[int, WebSocket] = {}
        self._lock = asyncio.Lock()

    # ── Bağlantı Yönetimi ────────────────────────────────────────────────

    async def connect(self, user_id: int, websocket: WebSocket) -> None:
        """Yeni bağlantıyı kabul et ve kaydet."""
        await websocket.accept()
        async with self._lock:
            # Aynı kullanıcının eski bağlantısını kapat
            old_ws = self._connections.get(user_id)
            if old_ws:
                try:
                    await old_ws.close(code=1000)
                except Exception:
                    pass
            self._connections[user_id] = websocket
        logger.info("WS bağlandı: user_id=%s  toplam=%s", user_id, len(self._connections))

    async def disconnect(self, user_id: int) -> None:
        """Bağlantıyı kaldır."""
        async with self._lock:
            self._connections.pop(user_id, None)
        logger.info("WS ayrıldı: user_id=%s  toplam=%s", user_id, len(self._connections))

    # ── Mesaj Gönderimi ──────────────────────────────────────────────────

    async def send_to(self, user_id: int, message: dict[str, Any]) -> bool:
        """Belirli bir kullanıcıya JSON mesajı gönder.

        Returns:
            True  — gönderim başarılı
            False — kullanıcı bağlı değil veya hata oluştu
        """
        ws = self._connections.get(user_id)
        if ws is None:
            return False
        try:
            await ws.send_json(message)
            return True
        except Exception as exc:
            logger.warning("send_to başarısız user_id=%s: %s", user_id, exc)
            await self.disconnect(user_id)
            return False

    async def broadcast_to_drivers(
        self,
        message: dict[str, Any],
        driver_ids: list[int],
    ) -> None:
        """Online sürücü listesine aynı mesajı gönder."""
        tasks = [self.send_to(did, message) for did in driver_ids]
        await asyncio.gather(*tasks, return_exceptions=True)

    # ── Yardımcılar ──────────────────────────────────────────────────────

    def is_connected(self, user_id: int) -> bool:
        return user_id in self._connections

    @property
    def connected_user_ids(self) -> list[int]:
        return list(self._connections.keys())


# Global tekil örnek
manager = ConnectionManager()
