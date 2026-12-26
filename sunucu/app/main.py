from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app import orm_modeller  # noqa: F401  (tabloların Base'e kaydolması için)
from app.ayarlar import get_ayarlar
from app.hata_isleyici import genel_500_isleyici
from app.rotalar import auth, kitaplar, oduncler, rezervasyonlar, uyeler
from app.veritabani import Base, engine


@asynccontextmanager
async def yasam_dongusu(_: FastAPI):
    get_ayarlar()  # SECRET_KEY yoksa sunucu hiç açılmasın
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="Kampüs Kütüphanesi", lifespan=yasam_dongusu)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


app.add_exception_handler(Exception, genel_500_isleyici)

GOVDE_LIMITI_BAYT = 1_000_000


@app.middleware("http")
async def govde_siniri(request: Request, sonraki):
    uzunluk = request.headers.get("content-length", "")
    if uzunluk.isdigit() and int(uzunluk) > GOVDE_LIMITI_BAYT:
        return JSONResponse(status_code=413, content={"detail": "İstek gövdesi çok büyük"})
    return await sonraki(request)


# Sonradan eklenen middleware en dışta çalışır: 413 cevabı da bu başlıkları alır.
@app.middleware("http")
async def guvenlik_basliklari(request: Request, sonraki):
    cevap = await sonraki(request)
    cevap.headers["X-Content-Type-Options"] = "nosniff"
    cevap.headers["X-Frame-Options"] = "DENY"
    cevap.headers["Referrer-Policy"] = "no-referrer"
    cevap.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    cevap.headers["Strict-Transport-Security"] = "max-age=31536000"
    # /docs sayfası dış betik yüklediği için CSP orada uygulanmaz.
    if request.url.path not in ("/docs", "/redoc"):
        cevap.headers["Content-Security-Policy"] = (
            "default-src 'self'; script-src 'self'; frame-ancestors 'none'"
        )
    return cevap


app.include_router(auth.router)
app.include_router(kitaplar.router)
app.include_router(oduncler.router)
app.include_router(rezervasyonlar.router)
app.include_router(uyeler.router)
