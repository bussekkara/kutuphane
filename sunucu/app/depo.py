"""Veri erişimi ve iş kuralları. Her yazma metodu TEK commit ile biter."""

import re
from datetime import datetime, timedelta

from fastapi import Depends, HTTPException
from sqlalchemy import and_, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.modeller import KitapGuncelle, KitapOlustur, NushaGuncelle, Uye
from app.orm_modeller import KitapDB, KullaniciDB, NushaDB, OduncDB, RezervasyonDB
from app.veritabani import get_db

ODUNC_SURESI_GUN = 14
UZATMA_GUN = 7
ODUNC_LIMITI = 3
AKTIF_REZERVASYON = ("bekliyor", "hazir")
# KTU-<kitap no>-<nüsha no>, ör. KTU-013-2
BARKOD_KALIBI = re.compile(r"KTU-([0-9]+)-([0-9]+)")


def cakisma(mesaj: str) -> HTTPException:
    return HTTPException(status_code=409, detail=mesaj)


class Depo:
    def __init__(self, db: Session) -> None:
        self.db = db

    def _kaydet(self, mesaj: str) -> None:
        try:
            self.db.commit()
        except IntegrityError:
            self.db.rollback()
            raise cakisma(mesaj) from None

    def _getir(self, model, kayit_id: int, ad: str):
        kayit = self.db.get(model, kayit_id)
        if kayit is None:
            raise HTTPException(status_code=404, detail=f"{ad} bulunamadı")
        return kayit

    # --- Kitaplar ve nüshalar ---

    def _kitap_suz(self, stmt, kategori: str | None, q: str | None):
        """Liste ve toplam sayı aynı süzgeci kullansın diye tek yerde."""
        if kategori:
            stmt = stmt.where(KitapDB.kategori == kategori)
        if q:
            stmt = stmt.where(
                or_(
                    KitapDB.baslik.contains(q, autoescape=True),
                    KitapDB.yazar.contains(q, autoescape=True),
                )
            )
        return stmt

    def kitap_say(self, kategori: str | None, q: str | None) -> int:
        stmt = self._kitap_suz(select(func.count(KitapDB.id)), kategori, q)
        return self.db.scalar(stmt)

    def kitap_listele(
        self, kategori: str | None, q: str | None, sayfa: int, boyut: int
    ) -> list[KitapDB]:
        # selectinload: rafta_sayisi için kitap başına ayrı sorgu atılmasın (N+1).
        stmt = select(KitapDB).options(selectinload(KitapDB.nushalar))
        stmt = self._kitap_suz(stmt, kategori, q)
        stmt = stmt.order_by(KitapDB.baslik, KitapDB.id)
        stmt = stmt.limit(boyut).offset((sayfa - 1) * boyut)
        return list(self.db.scalars(stmt))

    def kategoriler(self) -> list[str]:
        stmt = select(KitapDB.kategori).distinct().order_by(KitapDB.kategori)
        return list(self.db.scalars(stmt))

    def kitap_getir(self, kitap_id: int) -> KitapDB:
        return self._getir(KitapDB, kitap_id, "Kitap")

    def kitap_ekle(self, veri: KitapOlustur) -> KitapDB:
        kitap = KitapDB(**veri.model_dump(exclude={"barkodlar"}))
        kitap.nushalar = [NushaDB(barkod=barkod) for barkod in veri.barkodlar]
        self.db.add(kitap)
        self._kaydet("Bu ISBN ya da barkod zaten kayıtlı")
        return kitap

    def kitap_guncelle(self, kitap_id: int, veri: KitapGuncelle) -> KitapDB:
        kitap = self.kitap_getir(kitap_id)
        for alan, deger in veri.model_dump().items():
            setattr(kitap, alan, deger)
        self._kaydet("Bu ISBN zaten kayıtlı")
        return kitap

    def kitap_sil(self, kitap_id: int) -> None:
        kitap = self.kitap_getir(kitap_id)
        # İade edilmiş ödünç kayıtları da silinmemeli (Z4).
        if any(nusha.oduncler for nusha in kitap.nushalar):
            raise cakisma("Ödünç geçmişi olan kitap silinemez")
        self.db.delete(kitap)
        self.db.commit()

    def siradaki_barkod(self, kitap_id: int | None) -> str:
        """Boş bir barkod ÖNERİR; ayırmaz. Tekrarı yine UNIQUE kısıtı engeller."""
        kaliplar = [
            (int(e[1]), int(e[2]), nusha_kitap_id)
            for barkod, nusha_kitap_id in self.db.execute(select(NushaDB.barkod, NushaDB.kitap_id))
            if (e := BARKOD_KALIBI.fullmatch(barkod))
        ]
        if kitap_id is not None:
            self.kitap_getir(kitap_id)  # kitap yoksa 404
            kitap_no = next((k for k, _, sahibi in kaliplar if sahibi == kitap_id), None)
            if kitap_no is not None:
                son = max(n for k, n, _ in kaliplar if k == kitap_no)
                return f"KTU-{kitap_no:03d}-{son + 1}"
        return f"KTU-{max((k for k, _, _ in kaliplar), default=0) + 1:03d}-1"

    def nusha_ekle(self, kitap_id: int, barkod: str) -> NushaDB:
        kitap = self.kitap_getir(kitap_id)
        nusha = NushaDB(barkod=barkod, durum="rafta")
        kitap.nushalar.append(nusha)
        self._siradakini_hazirla(kitap_id)
        self._kaydet("Bu barkod zaten kayıtlı")
        return nusha

    def nusha_barkodla(self, barkod: str) -> NushaDB:
        stmt = select(NushaDB).where(NushaDB.barkod == barkod)
        nusha = self.db.scalar(stmt)
        if nusha is None:
            raise HTTPException(status_code=404, detail="Nüsha bulunamadı")
        return nusha

    def nusha_guncelle(self, nusha_id: int, veri: NushaGuncelle) -> NushaDB:
        nusha = self._getir(NushaDB, nusha_id, "Nüsha")
        if nusha.durum == "oduncte":
            raise cakisma("Ödünçteki nüsha düzenlenemez, önce iade alın")
        bulundu = nusha.durum == "kayip" and veri.durum == "rafta"
        nusha.barkod = veri.barkod
        nusha.durum = veri.durum
        if bulundu:
            self._siradakini_hazirla(nusha.kitap_id)
        self._kaydet("Bu barkod zaten kayıtlı")
        return nusha

    def nusha_sil(self, nusha_id: int) -> None:
        nusha = self._getir(NushaDB, nusha_id, "Nüsha")
        if nusha.oduncler:
            raise cakisma("Ödünç geçmişi olan nüsha silinemez")
        if len(nusha.kitap.nushalar) == 1:
            raise cakisma("Kitabın son nüshası silinemez")
        self.db.delete(nusha)
        self.db.commit()

    # --- Üyeler ---

    def uye_ara(self, q: str) -> list[Uye]:
        # outerjoin: hiç ödüncü olmayan üye de 0 sayısıyla listede kalsın.
        stmt = (
            select(KullaniciDB.id, KullaniciDB.kullanici_adi, func.count(OduncDB.id))
            .outerjoin(
                OduncDB,
                and_(OduncDB.kullanici_id == KullaniciDB.id, OduncDB.durum == "aktif"),
            )
            .where(
                KullaniciDB.rol == "uye",
                KullaniciDB.kullanici_adi.contains(q, autoescape=True),
            )
            .group_by(KullaniciDB.id)
            .order_by(KullaniciDB.kullanici_adi)
            .limit(10)
        )
        return [
            Uye(id=id_, kullanici_adi=ad, aktif_odunc=sayi)
            for id_, ad, sayi in self.db.execute(stmt)
        ]

    # --- Ödünçler ---

    def aktif_odunc_sayisi(self, kullanici_id: int) -> int:
        stmt = (
            select(func.count())
            .select_from(OduncDB)
            .where(OduncDB.kullanici_id == kullanici_id, OduncDB.durum == "aktif")
        )
        return self.db.scalar(stmt)

    def odunc_ver(self, nusha_id: int, kullanici_id: int) -> OduncDB:
        nusha = self._getir(NushaDB, nusha_id, "Nüsha")
        uye = self._getir(KullaniciDB, kullanici_id, "Üye")
        if uye.rol != "uye":
            raise HTTPException(status_code=404, detail="Üye bulunamadı")
        if nusha.durum != "rafta":
            raise cakisma("Nüsha rafta değil")
        if self.aktif_odunc_sayisi(kullanici_id) >= ODUNC_LIMITI:
            raise cakisma("Ödünç limiti dolu")

        simdi = datetime.now()
        nusha.durum = "oduncte"
        odunc = OduncDB(
            nusha=nusha,
            kullanici=uye,
            alis_tarihi=simdi.isoformat(),
            son_iade_tarihi=(simdi + timedelta(days=ODUNC_SURESI_GUN)).isoformat(),
        )
        self.db.add(odunc)
        # Üyenin bu kitap için rezervasyonu varsa amacına ulaştı.
        rezervasyon = self._aktif_rezervasyon(nusha.kitap_id, kullanici_id)
        if rezervasyon is not None:
            rezervasyon.durum = "tamamlandi"
        self._kaydet("Bu nüsha zaten ödünçte")
        return odunc

    def iade_al(self, odunc_id: int) -> OduncDB:
        odunc = self._getir(OduncDB, odunc_id, "Ödünç")
        if odunc.durum != "aktif":
            raise cakisma("Bu ödünç zaten iade edilmiş")
        odunc.durum = "iade_edildi"
        odunc.iade_tarihi = datetime.now().isoformat()
        odunc.nusha.durum = "rafta"
        self._siradakini_hazirla(odunc.nusha.kitap_id)
        self.db.commit()
        return odunc

    def uzat(self, odunc_id: int, kullanici_id: int) -> OduncDB:
        odunc = self._getir(OduncDB, odunc_id, "Ödünç")
        if odunc.kullanici_id != kullanici_id:
            raise HTTPException(status_code=403, detail="Bu ödünç size ait değil")
        if odunc.durum != "aktif":
            raise cakisma("Bu ödünç zaten iade edilmiş")
        if odunc.uzatildi:
            raise cakisma("Süre yalnız bir kez uzatılabilir")
        if odunc.son_iade_tarihi < datetime.now().isoformat():
            raise cakisma("Gecikmiş ödünç uzatılamaz")
        stmt = select(RezervasyonDB).where(
            RezervasyonDB.kitap_id == odunc.nusha.kitap_id,
            RezervasyonDB.durum.in_(AKTIF_REZERVASYON),
        )
        if self.db.scalars(stmt).first() is not None:
            raise cakisma("Kitapta bekleyen rezervasyon var")
        yeni = datetime.fromisoformat(odunc.son_iade_tarihi) + timedelta(days=UZATMA_GUN)
        odunc.son_iade_tarihi = yeni.isoformat()
        odunc.uzatildi = True
        self.db.commit()
        return odunc

    def odunc_listele(
        self, kullanici_id: int | None = None, gecikmis: bool = False
    ) -> list[OduncDB]:
        stmt = select(OduncDB).options(
            selectinload(OduncDB.nusha).selectinload(NushaDB.kitap),
            selectinload(OduncDB.kullanici),
        )
        if kullanici_id is not None:
            stmt = stmt.where(OduncDB.kullanici_id == kullanici_id)
        if gecikmis:
            stmt = stmt.where(
                OduncDB.durum == "aktif",
                OduncDB.son_iade_tarihi < datetime.now().isoformat(),
            )
        return list(self.db.scalars(stmt.order_by(OduncDB.son_iade_tarihi)))

    # --- Rezervasyonlar ---

    def _aktif_rezervasyon(self, kitap_id: int, kullanici_id: int) -> RezervasyonDB | None:
        stmt = select(RezervasyonDB).where(
            RezervasyonDB.kitap_id == kitap_id,
            RezervasyonDB.kullanici_id == kullanici_id,
            RezervasyonDB.durum.in_(AKTIF_REZERVASYON),
        )
        return self.db.scalars(stmt).first()

    def _kitap_uyede_mi(self, kitap_id: int, kullanici_id: int) -> bool:
        stmt = (
            select(OduncDB.id)
            .join(OduncDB.nusha)
            .where(
                NushaDB.kitap_id == kitap_id,
                OduncDB.kullanici_id == kullanici_id,
                OduncDB.durum == "aktif",
            )
        )
        return self.db.scalars(stmt).first() is not None

    def _siradakini_hazirla(self, kitap_id: int) -> None:
        """En eski bekleyen rezervasyonu 'hazir' yapar (commit çağırana aittir)."""
        stmt = (
            select(RezervasyonDB)
            .where(RezervasyonDB.kitap_id == kitap_id, RezervasyonDB.durum == "bekliyor")
            .order_by(RezervasyonDB.olusturma_zamani)
        )
        siradaki = self.db.scalars(stmt).first()
        if siradaki is not None:
            siradaki.durum = "hazir"

    def rezervasyon_ekle(self, kitap_id: int, kullanici_id: int) -> RezervasyonDB:
        kitap = self.kitap_getir(kitap_id)
        if self._kitap_uyede_mi(kitap_id, kullanici_id):
            raise cakisma("Bu kitap zaten sizde")
        if kitap.rafta_sayisi > 0:
            raise cakisma("Rafta nüsha var, rezervasyon gerekmez")
        if self._aktif_rezervasyon(kitap_id, kullanici_id) is not None:
            raise cakisma("Bu kitap için zaten sıradasınız")
        rezervasyon = RezervasyonDB(
            kitap=kitap,
            kullanici_id=kullanici_id,
            olusturma_zamani=datetime.now().isoformat(),
        )
        self.db.add(rezervasyon)
        self.db.commit()
        return rezervasyon

    def rezervasyon_iptal(self, rez_id: int, kullanici_id: int) -> None:
        rezervasyon = self._getir(RezervasyonDB, rez_id, "Rezervasyon")
        if rezervasyon.kullanici_id != kullanici_id:
            raise HTTPException(status_code=403, detail="Bu rezervasyon size ait değil")
        if rezervasyon.durum not in AKTIF_REZERVASYON:
            raise cakisma("Bu rezervasyon zaten kapanmış")
        hazirdi = rezervasyon.durum == "hazir"
        rezervasyon.durum = "iptal"
        if hazirdi:
            self._siradakini_hazirla(rezervasyon.kitap_id)
        self.db.commit()

    def suren_rezervasyonlar(self) -> list[RezervasyonDB]:
        stmt = (
            select(RezervasyonDB)
            .options(selectinload(RezervasyonDB.kitap), selectinload(RezervasyonDB.kullanici))
            .where(RezervasyonDB.durum.in_(AKTIF_REZERVASYON))
            # Alfabede "hazir" sonra geldiği için desc() teslim bekleyenleri başa alır.
            .order_by(RezervasyonDB.durum.desc(), RezervasyonDB.olusturma_zamani)
        )
        return list(self.db.scalars(stmt))

    def rezervasyonlarim(self, kullanici_id: int) -> list[RezervasyonDB]:
        stmt = (
            select(RezervasyonDB)
            .options(selectinload(RezervasyonDB.kitap), selectinload(RezervasyonDB.kullanici))
            .where(RezervasyonDB.kullanici_id == kullanici_id)
            .order_by(RezervasyonDB.olusturma_zamani.desc())
        )
        return list(self.db.scalars(stmt))


def get_depo(db: Session = Depends(get_db)) -> Depo:
    return Depo(db)
