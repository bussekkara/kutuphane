from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator
from pydantic.alias_generators import to_camel

# Baştaki/sondaki boşlukları atar; yalnız boşluktan oluşan metni reddeder.
Metin = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]

# ad@site.com biçimi. Adresin gerçekten var olup olmadığını denetlemez.
Eposta = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        max_length=200,
        pattern=r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$",
    ),
]


class KamelModel(BaseModel):
    """snake_case Python alanlarını camelCase JSON'a bağlayan taban sınıf."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class KullaniciKayit(KamelModel):
    kullanici_adi: Metin
    eposta: Eposta
    sifre: str = Field(min_length=8)

    @field_validator("sifre")
    @classmethod
    def bcrypt_siniri(cls, sifre: str) -> str:
        if len(sifre.encode("utf-8")) > 72:
            raise ValueError("Şifre en fazla 72 bayt olabilir")
        return sifre


class Kullanici(KamelModel):
    id: int
    kullanici_adi: str
    eposta: str
    rol: Literal["uye", "kutuphaneci"]


class Uye(KamelModel):
    """Üye aramasının sonucu; e-posta gibi gereksiz kişisel veri dönmez."""

    id: int
    kullanici_adi: str
    aktif_odunc: int


class Token(BaseModel):
    """KamelModel DEĞİL: OAuth2 standardı access_token/token_type bekler."""

    access_token: str
    token_type: str = "bearer"


class KitapGuncelle(KamelModel):
    baslik: Metin
    yazar: Metin
    isbn: Metin
    yayin_yili: int = Field(ge=1450, le=2100)
    kategori: Metin
    # İsteğe bağlı: https adresi ya da istemcideki /kapaklar klasöründen bir dosya.
    # javascript: gibi adresler reddedilir.
    kapak_url: str | None = Field(
        default=None, max_length=500, pattern=r"^(https://\S+|/kapaklar/[A-Za-z0-9_-]+\.jpg)$"
    )


class KitapOlustur(KitapGuncelle):
    # Her kitabın en az bir nüshası olmalı (Z2).
    barkodlar: list[Metin] = Field(min_length=1)


class Kitap(KitapGuncelle):
    id: int
    rafta_sayisi: int


class NushaOlustur(KamelModel):
    barkod: Metin


class KitapSayisi(KamelModel):
    toplam: int


class SiradakiBarkod(KamelModel):
    barkod: str


class NushaGuncelle(KamelModel):
    barkod: Metin
    durum: Literal["rafta", "kayip"]


class Nusha(KamelModel):
    id: int
    kitap_id: int
    barkod: str
    durum: Literal["rafta", "oduncte", "kayip"]


class KitapDetay(Kitap):
    nushalar: list[Nusha]


class OduncOlustur(KamelModel):
    nusha_id: int
    kullanici_id: int


class Odunc(KamelModel):
    id: int
    nusha_id: int
    kullanici_id: int
    kullanici_adi: str
    kitap_baslik: str
    barkod: str
    alis_tarihi: str
    son_iade_tarihi: str
    iade_tarihi: str | None
    durum: Literal["aktif", "iade_edildi"]
    uzatildi: bool


class RezervasyonOlustur(KamelModel):
    kitap_id: int


class Rezervasyon(KamelModel):
    id: int
    kitap_id: int
    kitap_baslik: str
    yazar: str
    kategori: str
    kapak_url: str | None
    kullanici_adi: str
    olusturma_zamani: str
    durum: Literal["bekliyor", "hazir", "iptal", "tamamlandi"]
