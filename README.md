# 🚗 CankayaCars

Uber benzeri, gerçek zamanlı sürüş talep uygulaması. **FastAPI** tabanlı bir backend REST API'si ve **React Native / Expo** ile geliştirilmiş bir mobil uygulama içerir.

---

## 📋 İçindekiler

- [Proje Yapısı](#-proje-yapısı)
- [Özellikler](#-özellikler)
- [Teknik Stack](#-teknik-stack)
- [Gereksinimler](#-gereksinimler)
- [Kurulum & Çalıştırma](#-kurulum--çalıştırma)
  - [Backend](#1-backend-fastapi)
  - [Mobile](#2-mobile-react-native--expo)
- [API Endpointleri](#-api-endpointleri)
- [Kullanım Senaryoları](#-kullanım-senaryoları)

---

## 📁 Proje Yapısı

```
CankayaCarsProject/
├── backend/                  # FastAPI REST API
│   ├── main.py               # Uygulama giriş noktası
│   ├── database.py           # SQLite veritabanı bağlantısı
│   ├── models.py             # SQLAlchemy ORM modelleri
│   ├── schemas.py            # Pydantic şemaları
│   ├── auth.py               # JWT kimlik doğrulama
│   ├── requirements.txt      # Python bağımlılıkları
│   └── routers/
│       ├── auth_router.py    # Kayıt & giriş endpointleri
│       ├── user_router.py    # Kullanıcı & sürücü endpointleri
│       └── ride_router.py    # Sürüş talebi endpointleri
└── mobile/                   # React Native / Expo uygulaması
    ├── app/
│   ├── (auth)/           # Giriş & kayıt ekranları
│   │   ├── login.tsx
│   │   └── register.tsx
│   └── (app)/            # Ana uygulama ekranları
│       ├── home.tsx      # Harita & sürüş ekranı
│       ├── role-select.tsx
│       └── profile.tsx
    ├── services/
    │   └── api.ts            # Backend API istemcisi
    ├── contexts/
    │   └── AuthContext.tsx   # Kimlik doğrulama context'i
    └── package.json
```

---

## ✨ Özellikler

- 🔐 **JWT Kimlik Doğrulama** — Kayıt ol, giriş yap, token tabanlı oturum yönetimi
- 👤 **Çift Rol Sistemi** — Kullanıcı (yolcu) veya Sürücü olarak kullanım
- 🗺️ **Harita Entegrasyonu** — Expo Location + React Native Maps ile canlı konum
- 🚕 **Sürüş Yönetimi** — Talep oluştur, kabul et, reddet, iptal et, tamamla
- 📡 **Sürücü Durumu** — Sürücüler online/offline geçiş yapabilir
- 📍 **Konum Güncellemesi** — Sürücü konumu gerçek zamanlı olarak güncellenir

---

## 🛠 Teknik Stack

| Katman   | Teknoloji                                             |
|----------|-------------------------------------------------------|
| Backend  | Python 3.11+, FastAPI, SQLAlchemy, SQLite, JWT (Jose) |
| Mobile   | React Native, Expo SDK 54, TypeScript, Expo Router    |
| Harita   | React Native Maps, Expo Location                      |
| Auth     | PassLib + BCrypt, python-jose                         |

---

## ✅ Gereksinimler

### Backend için
- **Python 3.11+** — [python.org](https://www.python.org/downloads/)
- **pip** (Python ile birlikte gelir)

### Mobile için
- **Node.js 18+** — [nodejs.org](https://nodejs.org/)
- **npm** (Node.js ile birlikte gelir)
- **Expo Go** uygulaması (iOS veya Android cihazınıza App Store / Play Store'dan yükleyin)
  - VEYA iOS Simulator (macOS + Xcode gerektirir)
  - VEYA Android Emulator (Android Studio gerektirir)

---

## 🚀 Kurulum & Çalıştırma

### 1. Backend (FastAPI)

#### Adım 1 — Proje dizinine gidin

```bash
cd CankayaCarsProject/backend
```

#### Adım 2 — Sanal ortam oluşturun (önerilir)

```bash
python3 -m venv venv
source venv/bin/activate  # macOS / Linux
# venv\Scripts\activate   # Windows
```

#### Adım 3 — Bağımlılıkları yükleyin

```bash
pip install -r requirements.txt
```

#### Adım 4 — Ortam değişkenleri (opsiyonel)

Güvenli bir `SECRET_KEY` kullanmak isterseniz backend klasöründe bir `.env` dosyası oluşturun:

```env
SECRET_KEY=cok_gizli_bir_anahtar_buraya_yazin
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
DATABASE_URL=sqlite:///./cankaya_cars.db
```

> **Not:** `.env` dosyası oluşturmazsanız, uygulama varsayılan değerlerle çalışır (geliştirme ortamı için yeterlidir).

#### Adım 5 — Sunucuyu başlatın

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Sunucu başarıyla çalışırsa şu adreslere erişebilirsiniz:

| Adres | Açıklama |
|-------|----------|
| `http://localhost:8000` | API ana sayfası |
| `http://localhost:8000/docs` | Swagger UI (interaktif API dökümantasyonu) |
| `http://localhost:8000/health` | Sağlık kontrolü |

---

### 2. Mobile (React Native / Expo)

#### Adım 1 — Mobile dizinine gidin

```bash
cd CankayaCarsProject/mobile
```

#### Adım 2 — Bağımlılıkları yükleyin

```bash
npm install
```

#### Adım 3 — Backend URL'ini ayarlayın

`services/api.ts` dosyasını açın ve `BASE_URL` satırını ortamınıza göre düzenleyin:

```typescript
// Android Emülatörde:
const BASE_URL = 'http://10.0.2.2:8000';

// iOS Simülatörde:
const BASE_URL = 'http://localhost:8000';

// Gerçek fiziksel cihazda (Expo Go):
// Terminalinizde `ifconfig | grep inet` komutuyla IP adresinizi öğrenin
const BASE_URL = 'http://192.168.1.XXX:8000';  // Kendi IP adresiniz
```

#### Adım 4 — Uygulamayı başlatın

```bash
npx expo start
```

Terminalde bir QR kodu görünecektir. Ardından:

- 📱 **Gerçek Cihaz:** Expo Go uygulamasını açın ve QR kodu tarayın
- 🤖 **Android Emülatör:** `a` tuşuna basın
- 🍎 **iOS Simülatör:** `i` tuşuna basın (Xcode gerekli)
- 🌐 **Web:** `w` tuşuna basın

---

## 📡 API Endpointleri

### Auth
| Method | Endpoint | Açıklama |
|--------|----------|----------|
| `POST` | `/auth/register` | Yeni kullanıcı kaydı |
| `POST` | `/auth/login` | Giriş yap, JWT token al |

### Kullanıcı
| Method | Endpoint | Açıklama |
|--------|----------|----------|
| `GET` | `/users/me` | Profil bilgilerini getir |
| `PUT` | `/users/me` | Rol güncelle (`user` / `driver`) |
| `PUT` | `/users/me/location` | Konum güncelle |
| `PUT` | `/users/me/online` | Online/Offline durumunu değiştir |
| `GET` | `/users/drivers/online` | Online sürücüleri listele |

### Sürüş Talepleri
| Method | Endpoint | Açıklama |
|--------|----------|----------|
| `POST` | `/rides/` | Yeni sürüş talebi oluştur |
| `GET` | `/rides/pending` | Bekleyen talepleri listele (sürücü) |
| `GET` | `/rides/my` | Kendi taleplerini listele |
| `PUT` | `/rides/{id}/accept` | Talebi kabul et |
| `PUT` | `/rides/{id}/reject` | Talebi reddet |
| `PUT` | `/rides/{id}/cancel` | Talebi iptal et |
| `PUT` | `/rides/{id}/complete` | Sürüşü tamamla |

> Tüm `/users` ve `/rides` endpointleri için `Authorization: Bearer <token>` header'ı gereklidir.

---

## 🎭 Kullanım Senaryoları

### Yolcu Akışı
1. Kayıt ol / Giriş yap
2. Rol seçme ekranında **"Yolcu"** seç
3. Harita üzerinden alış ve bırakış noktalarını seç
4. Sürüş talebi oluştur
5. Sürücünün kabul etmesini bekle

### Sürücü Akışı
1. Kayıt ol / Giriş yap
2. Rol seçme ekranında **"Sürücü"** seç
3. Online durumuna geç
4. Bekleyen talepleri görüntüle
5. Talepleri kabul et veya reddet
6. Sürüşü tamamla

---

## 🔧 Sorun Giderme

**Backend başlamıyor:**
- Python versiyonunuzu kontrol edin: `python3 --version`
- Sanal ortamın aktif olduğundan emin olun

**Mobil uygulama backend'e bağlanamıyor:**
- Backend'in `0.0.0.0` adresinde çalıştığını kontrol edin
- `api.ts` içindeki `BASE_URL`'i doğru IP adresiyle güncelleyin
- Telefon ve bilgisayarın aynı Wi-Fi ağında olduğundan emin olun

**Expo başlamıyor:**
- `npm install` komutunu tekrar çalıştırın
- `npx expo install --fix` komutuyla bağımlılık uyumsuzluklarını düzeltin

---

## 📄 Lisans

Bu proje [MIT Lisansı](LICENSE) altında lisanslanmıştır.
