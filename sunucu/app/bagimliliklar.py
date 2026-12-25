import jwt
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.guvenlik import token_dogrula
from app.orm_modeller import KullaniciDB
from app.veritabani import get_db

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/token")


def get_current_user(
    token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)
) -> KullaniciDB:
    """Geçersiz ya da süresi dolmuş token -> 401 ("sen kimsin?")."""
    hata = HTTPException(
        status_code=401,
        detail="Kimlik doğrulanamadı",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        kullanici_id = int(token_dogrula(token)["sub"])
    except (jwt.InvalidTokenError, KeyError, ValueError):
        raise hata from None
    kullanici = db.get(KullaniciDB, kullanici_id)
    if kullanici is None:
        raise hata
    return kullanici


def get_current_kutuphaneci(
    kullanici: KullaniciDB = Depends(get_current_user),
) -> KullaniciDB:
    """Kimlik geçerli ama rol uygun değil -> 403."""
    if kullanici.rol != "kutuphaneci":
        raise HTTPException(status_code=403, detail="Bu işlem için kütüphaneci yetkisi gerekir")
    return kullanici


def get_current_uye(
    kullanici: KullaniciDB = Depends(get_current_user),
) -> KullaniciDB:
    if kullanici.rol != "uye":
        raise HTTPException(status_code=403, detail="Bu işlem yalnız üyeler içindir")
    return kullanici
