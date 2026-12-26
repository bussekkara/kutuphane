from fastapi import APIRouter, Depends

from app.bagimliliklar import get_current_kutuphaneci, get_current_uye
from app.depo import Depo, get_depo
from app.modeller import Rezervasyon, RezervasyonOlustur
from app.orm_modeller import KullaniciDB

router = APIRouter(prefix="/rezervasyonlar", tags=["rezervasyonlar"])


@router.get("/benim", response_model=list[Rezervasyon])
def rezervasyonlarim(
    kullanici: KullaniciDB = Depends(get_current_uye), depo: Depo = Depends(get_depo)
):
    return depo.rezervasyonlarim(kullanici.id)


@router.get(
    "", response_model=list[Rezervasyon], dependencies=[Depends(get_current_kutuphaneci)]
)
def rezervasyon_liste(depo: Depo = Depends(get_depo)):
    return depo.suren_rezervasyonlar()


@router.post("", response_model=Rezervasyon, status_code=201)
def rezervasyon_olustur(
    veri: RezervasyonOlustur,
    kullanici: KullaniciDB = Depends(get_current_uye),
    depo: Depo = Depends(get_depo),
):
    return depo.rezervasyon_ekle(veri.kitap_id, kullanici.id)


@router.delete("/{rez_id}", status_code=204)
def rezervasyon_iptal(
    rez_id: int,
    kullanici: KullaniciDB = Depends(get_current_uye),
    depo: Depo = Depends(get_depo),
) -> None:
    depo.rezervasyon_iptal(rez_id, kullanici.id)
