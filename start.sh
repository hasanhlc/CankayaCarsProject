#!/usr/bin/env bash
# CankayaCars — Başlatma Scripti

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
MOBILE_DIR="$SCRIPT_DIR/mobile"
VENV="$BACKEND_DIR/venv"

cleanup() {
  echo -e "\nDurduruluyor..."
  kill $(jobs -p) 2>/dev/null || true
  lsof -ti tcp:8000 | xargs kill 2>/dev/null || true
  exit 0
}
trap cleanup SIGINT SIGTERM

# venv yoksa oluştur
if [[ ! -d "$VENV" ]]; then
  echo "venv oluşturuluyor..."
  python3 -m venv "$VENV"
  "$VENV/bin/pip" install -q -r "$BACKEND_DIR/requirements.txt"
fi

# Backend başlat
echo "🖥️  Backend başlatılıyor → http://localhost:8000"
cd "$BACKEND_DIR"
"$VENV/bin/uvicorn" main:app --reload --host 0.0.0.0 --port 8000 &

# Backend hazır olana kadar bekle
until curl -sf http://localhost:8000/health > /dev/null 2>&1; do sleep 1; done
echo "✅ Backend hazır"

# Mobile başlat
echo "📱 Expo başlatılıyor..."
cd "$MOBILE_DIR"
npm start

wait
