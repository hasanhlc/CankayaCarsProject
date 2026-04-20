/**
 * WebSocket servis katmanı — CankayaCars
 *
 * Kullanım:
 *   import wsService from './wsService';
 *
 *   wsService.connect(token);
 *   wsService.on('ride_new', (data) => { ... });
 *   wsService.send({ type: 'ping' });
 *   wsService.disconnect();
 */

import { BASE_URL } from './api';

// HTTP → WS URL dönüşümü
const WS_BASE = BASE_URL.replace(/^http/, 'ws');

// ── Tipler ────────────────────────────────────────────────────────────────────

export type WSMessage = Record<string, any>;
export type MessageHandler = (data: WSMessage) => void;

// ── Sabitler ──────────────────────────────────────────────────────────────────

const RECONNECT_DELAY_MS = 3_000;
const MAX_RECONNECT_ATTEMPTS = 8;
const PING_INTERVAL_MS = 30_000;

// ── WSService Sınıfı ──────────────────────────────────────────────────────────

class WSService {
  private ws: WebSocket | null = null;
  private token: string | null = null;
  private listeners: Map<string, Set<MessageHandler>> = new Map();
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private intentionalClose = false;

  // ── Bağlantı ────────────────────────────────────────────────────────────────

  connect(token: string): void {
    this.token = token;
    this.intentionalClose = false;
    this.reconnectAttempts = 0;
    this._open();
  }

  disconnect(): void {
    this.intentionalClose = true;
    this._clearTimers();
    if (this.ws) {
      this.ws.close(1000, 'Kullanıcı çıkışı');
      this.ws = null;
    }
    this.token = null;
  }

  get isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  // ── Mesaj Gönderimi ──────────────────────────────────────────────────────────

  send(message: WSMessage): void {
    if (!this.isConnected) {
      console.warn('[WS] Bağlı değil, mesaj gönderilemiyor:', message.type);
      return;
    }
    this.ws!.send(JSON.stringify(message));
  }

  // ── Event Listener Sistemi ────────────────────────────────────────────────────

  on(type: string, handler: MessageHandler): () => void {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type)!.add(handler);

    // unsubscribe fonksiyonu döndür
    return () => this.off(type, handler);
  }

  off(type: string, handler: MessageHandler): void {
    this.listeners.get(type)?.delete(handler);
  }

  // ── Dahili ────────────────────────────────────────────────────────────────────

  private _open(): void {
    if (!this.token) return;

    const url = `${WS_BASE}/ws/${this.token}`;
    console.log('[WS] Bağlanıyor:', url);

    try {
      this.ws = new WebSocket(url);
    } catch (err) {
      console.error('[WS] WebSocket oluşturulamadı:', err);
      this._scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      console.log('[WS] Bağlantı kuruldu');
      this.reconnectAttempts = 0;
      this._startPing();
    };

    this.ws.onmessage = (event) => {
      try {
        const data: WSMessage = JSON.parse(event.data);
        this._dispatch(data);
      } catch {
        console.warn('[WS] JSON parse hatası:', event.data);
      }
    };

    this.ws.onerror = (error) => {
      console.warn('[WS] Hata:', error);
    };

    this.ws.onclose = (event) => {
      console.log('[WS] Bağlantı kapandı — kod:', event.code, 'neden:', event.reason);
      this._clearPing();
      if (!this.intentionalClose) {
        this._scheduleReconnect();
      }
    };
  }

  private _dispatch(data: WSMessage): void {
    const type = data?.type as string;
    if (!type) return;

    // Tüm mesajları dinleyen '*' handler'lar
    this.listeners.get('*')?.forEach((h) => h(data));
    // Type'a özel handler'lar
    this.listeners.get(type)?.forEach((h) => h(data));
  }

  private _scheduleReconnect(): void {
    if (this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      console.warn('[WS] Maksimum yeniden bağlantı denemesi aşıldı');
      return;
    }
    const delay = RECONNECT_DELAY_MS * Math.min(this.reconnectAttempts + 1, 4);
    console.log(
      `[WS] ${delay}ms sonra yeniden bağlanılacak (deneme ${this.reconnectAttempts + 1})`
    );
    this.reconnectTimer = setTimeout(() => {
      this.reconnectAttempts += 1;
      this._open();
    }, delay);
  }

  private _startPing(): void {
    this._clearPing();
    this.pingTimer = setInterval(() => {
      this.send({ type: 'ping' });
    }, PING_INTERVAL_MS);
  }

  private _clearPing(): void {
    if (this.pingTimer !== null) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private _clearTimers(): void {
    this._clearPing();
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }
}

// Singleton export
const wsService = new WSService();
export default wsService;
