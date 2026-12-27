from sqlalchemy import ForeignKey, Index, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.veritabani import Base


class KullaniciDB(Base):
    __tablename__ = "kullanicilar"

    id: Mapped[int] = mapped_column(primary_key=True)
    kullanici_adi: Mapped[str] = mapped_column(unique=True)
    eposta: Mapped[str]
    sifre_ozeti: Mapped[str]
    rol: Mapped[str] = mapped_column(default="uye")
    olusturma_zamani: Mapped[str]


class KitapDB(Base):
    __tablename__ = "kitaplar"

    id: Mapped[int] = mapped_column(primary_key=True)
    baslik: Mapped[str]
    yazar: Mapped[str]
    isbn: Mapped[str] = mapped_column(unique=True)
    yayin_yili: Mapped[int]
    kategori: Mapped[str]
    kapak_url: Mapped[str | None]

    nushalar: Mapped[list["NushaDB"]] = relationship(
        back_populates="kitap", cascade="all, delete-orphan"
    )
    rezervasyonlar: Mapped[list["RezervasyonDB"]] = relationship(
        back_populates="kitap", cascade="all, delete-orphan"
    )

    @property
    def rafta_sayisi(self) -> int:
        return sum(1 for nusha in self.nushalar if nusha.durum == "rafta")


class NushaDB(Base):
    __tablename__ = "nushalar"

    id: Mapped[int] = mapped_column(primary_key=True)
    kitap_id: Mapped[int] = mapped_column(ForeignKey("kitaplar.id"))
    barkod: Mapped[str] = mapped_column(unique=True)
    durum: Mapped[str] = mapped_column(default="rafta")

    kitap: Mapped[KitapDB] = relationship(back_populates="nushalar")
    oduncler: Mapped[list["OduncDB"]] = relationship(back_populates="nusha")


class OduncDB(Base):
    __tablename__ = "oduncler"
    # Kısmi UNIQUE indeks: bir nüshanın yalnız TEK aktif ödüncü olabilir.
    # İade edilmiş eski kayıtlar indekse girmez, bu yüzden saklanabilir.
    __table_args__ = (
        Index(
            "ux_oduncler_aktif_nusha",
            "nusha_id",
            unique=True,
            sqlite_where=text("durum = 'aktif'"),
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    nusha_id: Mapped[int] = mapped_column(ForeignKey("nushalar.id"))
    kullanici_id: Mapped[int] = mapped_column(ForeignKey("kullanicilar.id"))
    alis_tarihi: Mapped[str]
    son_iade_tarihi: Mapped[str]
    iade_tarihi: Mapped[str | None]
    durum: Mapped[str] = mapped_column(default="aktif")
    uzatildi: Mapped[bool] = mapped_column(default=False)

    nusha: Mapped[NushaDB] = relationship(back_populates="oduncler")
    kullanici: Mapped[KullaniciDB] = relationship()

    @property
    def kitap_baslik(self) -> str:
        return self.nusha.kitap.baslik

    @property
    def barkod(self) -> str:
        return self.nusha.barkod

    @property
    def kullanici_adi(self) -> str:
        return self.kullanici.kullanici_adi


class RezervasyonDB(Base):
    __tablename__ = "rezervasyonlar"

    id: Mapped[int] = mapped_column(primary_key=True)
    kitap_id: Mapped[int] = mapped_column(ForeignKey("kitaplar.id"))
    kullanici_id: Mapped[int] = mapped_column(ForeignKey("kullanicilar.id"))
    olusturma_zamani: Mapped[str]
    durum: Mapped[str] = mapped_column(default="bekliyor")

    kitap: Mapped[KitapDB] = relationship(back_populates="rezervasyonlar")
    kullanici: Mapped[KullaniciDB] = relationship()

    @property
    def kitap_baslik(self) -> str:
        return self.kitap.baslik

    @property
    def yazar(self) -> str:
        return self.kitap.yazar

    @property
    def kategori(self) -> str:
        return self.kitap.kategori

    @property
    def kapak_url(self) -> str | None:
        return self.kitap.kapak_url

    @property
    def kullanici_adi(self) -> str:
        return self.kullanici.kullanici_adi
