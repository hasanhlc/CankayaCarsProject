from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import engine, Base
from routers import auth_router, user_router, ride_router, ws_router

# Veritabanı tablolarını oluştur
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="CankayaCars API",
    description="Uber benzeri ulaşım uygulaması backend API'si",
    version="1.0.0"
)

# CORS ayarları — React Native'den bağlantıya izin ver
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Router'ları ekle
app.include_router(auth_router.router)
app.include_router(user_router.router)
app.include_router(ride_router.router)
app.include_router(ws_router.router)  # WebSocket endpoint


@app.get("/", tags=["Genel"])
def root():
    return {
        "app": "CankayaCars API",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.get("/health", tags=["Genel"])
def health_check():
    return {"status": "healthy"}
