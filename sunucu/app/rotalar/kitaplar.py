from fastapi import APIRouter, Depends, Query

from app.bagimliliklar import get_current_kutuphaneci
from app.depo import Depo, get_depo
from app.modeller import (
    Kitap,
    KitapDetay,
    KitapGuncelle,
    KitapOlustur,
    KitapSayisi,
    Nusha,
    NushaGuncelle,
    NushaOlustur,
    SiradakiBarkod,
)

router = APIRouter(tags=["kitaplar"])
YETKI = [Depends(get_current_kutuphaneci)]


@router.get("/kitaplar", response_model=list[Kitap])
def kitap_liste(
    kategori: str | None = None,
    q: str | None = Query(default=None, max_length=100),
    sayfa: int = Query(default=1, ge=1, le=10_000),
    boyut: int = Query(default=10, ge=1, le=50),
    depo: Depo = Depends(get_depo),
):
    return depo.kitap_listele(kategori, q, sayfa, boyut)


# Sabit yollu rotalar, /kitaplar/{kitap_id}'den ÖNCE tanımlanmalı.
@router.get("/kitaplar/sayi", response_model=KitapSayisi)
def kitap_sayisi(
    kategori: str | None = None,
    q: str | None = Query(default=None, max_length=100),
    depo: Depo = Depends(get_depo),
):
    return KitapSayisi(toplam=depo.kitap_say(kategori, q))


@router.get("/kitaplar/kategoriler", response_model=list[str])
def kategori_liste(depo: Depo = Depends(get_depo)):
    return depo.kategoriler()


@router.get("/kitaplar/{kitap_id}", response_model=KitapDetay)
def kitap_detay(kitap_id: int, depo: Depo = Depends(get_depo)):
    return depo.kitap_getir(kitap_id)


@router.post("/kitaplar", response_model=KitapDetay, status_code=201, dependencies=YETKI)
def kitap_olustur(veri: KitapOlustur, depo: Depo = Depends(get_depo)):
    return depo.kitap_ekle(veri)


@router.put("/kitaplar/{kitap_id}", response_model=KitapDetay, dependencies=YETKI)
def kitap_guncelle(kitap_id: int, veri: KitapGuncelle, depo: Depo = Depends(get_depo)):
    return depo.kitap_guncelle(kitap_id, veri)


@router.delete("/kitaplar/{kitap_id}", status_code=204, dependencies=YETKI)
def kitap_sil(kitap_id: int, depo: Depo = Depends(get_depo)) -> None:
    depo.kitap_sil(kitap_id)


@router.post(
    "/kitaplar/{kitap_id}/nushalar", response_model=Nusha, status_code=201, dependencies=YETKI
)
def nusha_olustur(kitap_id: int, veri: NushaOlustur, depo: Depo = Depends(get_depo)):
    return depo.nusha_ekle(kitap_id, veri.barkod)


@router.get("/nushalar/barkod/{barkod}", response_model=Nusha, dependencies=YETKI)
def nusha_barkodla(barkod: str, depo: Depo = Depends(get_depo)):
    return depo.nusha_barkodla(barkod)


@router.get("/nushalar/siradaki-barkod", response_model=SiradakiBarkod, dependencies=YETKI)
def siradaki_barkod(kitap_id: int | None = None, depo: Depo = Depends(get_depo)):
    return SiradakiBarkod(barkod=depo.siradaki_barkod(kitap_id))


@router.put("/nushalar/{nusha_id}", response_model=Nusha, dependencies=YETKI)
def nusha_guncelle(nusha_id: int, veri: NushaGuncelle, depo: Depo = Depends(get_depo)):
    return depo.nusha_guncelle(nusha_id, veri)


@router.delete("/nushalar/{nusha_id}", status_code=204, dependencies=YETKI)
def nusha_sil(nusha_id: int, depo: Depo = Depends(get_depo)) -> None:
    depo.nusha_sil(nusha_id)
