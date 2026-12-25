from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

from app.ayarlar import get_ayarlar
from app.orm_modeller import KullaniciDB


def sifre_ozetle(sifre: str) -> str:
    """Tuz otomatik üretilip özetin içine gömülür."""
    return bcrypt.hashpw(sifre.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def sifre_dogrula(sifre: str, ozet: str) -> bool:
    veri = sifre.encode("utf-8")
    # bcrypt 5.x, 72 bayttan uzun girdide ValueError fırlatır.
    return len(veri) <= 72 and bcrypt.checkpw(veri, ozet.encode("utf-8"))


def token_uret(kullanici: KullaniciDB) -> str:
    ayarlar = get_ayarlar()
    payload = {
        "sub": str(kullanici.id),
        "rol": kullanici.rol,
        "exp": datetime.now(timezone.utc)
        + timedelta(minutes=ayarlar.access_token_expire_minutes),
    }
    return jwt.encode(payload, ayarlar.secret_key, algorithm=ayarlar.algorithm)


def token_dogrula(token: str) -> dict:
    ayarlar = get_ayarlar()
    return jwt.decode(token, ayarlar.secret_key, algorithms=[ayarlar.algorithm])
