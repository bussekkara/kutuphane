from fastapi import APIRouter, Depends

from app.bagimliliklar import get_current_kutuphaneci, get_current_uye
from app.depo import Depo, get_depo
from app.modeller import Odunc, OduncOlustur
from app.orm_modeller import KullaniciDB

router = APIRouter(prefix="/oduncler", tags=["oduncler"])
YETKI = [Depends(get_current_kutuphaneci)]


@router.get("/benim", response_model=list[Odunc])
def odunclerim(
    kullanici: KullaniciDB = Depends(get_current_uye), depo: Depo = Depends(get_depo)
):
    # Kullanıcı kimliği istekten değil TOKEN'dan alınır.
    return depo.odunc_listele(kullanici_id=kullanici.id)


@router.get("", response_model=list[Odunc], dependencies=YETKI)
def odunc_liste(gecikmis: bool = False, depo: Depo = Depends(get_depo)):
    return depo.odunc_listele(gecikmis=gecikmis)


@router.post("", response_model=Odunc, status_code=201, dependencies=YETKI)
def odunc_olustur(veri: OduncOlustur, depo: Depo = Depends(get_depo)):
    return depo.odunc_ver(veri.nusha_id, veri.kullanici_id)


@router.post("/{odunc_id}/iade", response_model=Odunc, dependencies=YETKI)
def iade(odunc_id: int, depo: Depo = Depends(get_depo)):
    return depo.iade_al(odunc_id)


@router.post("/{odunc_id}/uzat", response_model=Odunc)
def uzat(
    odunc_id: int,
    kullanici: KullaniciDB = Depends(get_current_uye),
    depo: Depo = Depends(get_depo),
):
    return depo.uzat(odunc_id, kullanici.id)
