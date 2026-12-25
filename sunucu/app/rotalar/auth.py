from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.bagimliliklar import get_current_user
from app.guvenlik import sifre_dogrula, sifre_ozetle, token_uret
from app.gunluk import logger
from app.hiz_siniri import hiz_sinirlayici
from app.modeller import Kullanici, KullaniciKayit, Token
from app.orm_modeller import KullaniciDB
from app.veritabani import get_db

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/kayit", response_model=Kullanici, status_code=201)
def kayit(veri: KullaniciKayit, db: Session = Depends(get_db)):
    # Kayıt olan herkes "uye" olur; kütüphaneci hesabı yalnız tohum verisiyle açılır.
    kullanici = KullaniciDB(
        kullanici_adi=veri.kullanici_adi,
        eposta=veri.eposta,
        sifre_ozeti=sifre_ozetle(veri.sifre),
        rol="uye",
        olusturma_zamani=datetime.now().isoformat(),
    )
    db.add(kullanici)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Bu kullanıcı adı zaten kayıtlı") from None
    return kullanici


@router.post("/token", response_model=Token, dependencies=[Depends(hiz_sinirlayici)])
def giris(
    form_verisi: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)
):
    stmt = select(KullaniciDB).where(KullaniciDB.kullanici_adi == form_verisi.username)
    kullanici = db.execute(stmt).scalar_one_or_none()
    if kullanici is None or not sifre_dogrula(form_verisi.password, kullanici.sifre_ozeti):
        logger.warning("basarisiz giris denemesi")
        raise HTTPException(
            status_code=401,
            detail="Kullanıcı adı ya da şifre hatalı",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return Token(access_token=token_uret(kullanici))


@router.get("/ben", response_model=Kullanici)
def ben(kullanici: KullaniciDB = Depends(get_current_user)):
    return kullanici
