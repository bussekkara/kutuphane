"""Örnek veri: `python -m app.tohum` (boş veritabanına yazar)."""

from datetime import datetime, timedelta

from sqlalchemy import select

from app.depo import ODUNC_SURESI_GUN
from app.guvenlik import sifre_ozetle
from app.orm_modeller import KitapDB, KullaniciDB, NushaDB, OduncDB, RezervasyonDB
from app.veritabani import Base, SessionLocal, engine

# Yalnız deneme hesapları; gerçek bir sistemde kullanılmaz.
HESAPLAR = [
    ("kutuphaneci", "Kutuphane123", "kutuphaneci"),
    ("ayse", "Uye12345", "uye"),
    ("buse", "Uye12345", "uye"),
    ("zeynep", "Uye12345", "uye"),
]

# (başlık, yazar, yıl, tür, nüsha sayısı)
KITAPLAR = [
    ("Kürk Mantolu Madonna", "Sabahattin Ali", 1943, "Roman", 2),
    ("Tutunamayanlar", "Oğuz Atay", 1972, "Roman", 1),
    ("Saatleri Ayarlama Enstitüsü", "Ahmet Hamdi Tanpınar", 1961, "Roman", 2),
    ("Clean Code", "Robert C. Martin", 2008, "Yazılım", 1),
    ("The Pragmatic Programmer", "Andrew Hunt", 2019, "Yazılım", 2),
    ("Introduction to Algorithms", "Thomas H. Cormen", 2022, "Yazılım", 3),
    ("Sapiens", "Yuval Noah Harari", 2015, "Tarih", 1),
    ("Nutuk", "Mustafa Kemal Atatürk", 1927, "Tarih", 3),
    ("Kozmos", "Carl Sagan", 1980, "Bilim", 1),
    ("Zamanın Kısa Tarihi", "Stephen Hawking", 1988, "Bilim", 2),
    ("Gen Bencildir", "Richard Dawkins", 1976, "Bilim", 1),
    ("İnce Memed", "Yaşar Kemal", 1955, "Roman", 2),
    ("Suç ve Ceza", "Fyodor Dostoyevski", 1866, "Roman", 3),
    ("Sefiller", "Victor Hugo", 1862, "Roman", 2),
    ("1984", "George Orwell", 1949, "Roman", 2),
    ("Aşk-ı Memnu", "Halit Ziya Uşaklıgil", 1900, "Roman", 1),
    ("Çalıkuşu", "Reşat Nuri Güntekin", 1922, "Roman", 2),
    ("Design Patterns", "Erich Gamma", 1994, "Yazılım", 1),
    ("Refactoring", "Martin Fowler", 2018, "Yazılım", 1),
    ("Fluent Python", "Luciano Ramalho", 2015, "Yazılım", 2),
    ("Code Complete", "Steve McConnell", 1993, "Yazılım", 1),
    ("Tüfek, Mikrop ve Çelik", "Jared Diamond", 1997, "Tarih", 2),
    ("İmparatorluğun En Uzun Yüzyılı", "İlber Ortaylı", 1983, "Tarih", 2),
    ("Devlet-i Aliyye", "Halil İnalcık", 2009, "Tarih", 1),
    ("Türlerin Kökeni", "Charles Darwin", 1859, "Bilim", 2),
    ("Bilimsel Devrimlerin Yapısı", "Thomas S. Kuhn", 1962, "Bilim", 1),
    ("Karanlık Bir Dünyada Bilimin Mum Işığı", "Carl Sagan", 1995, "Bilim", 1),
    ("Böyle Buyurdu Zerdüşt", "Friedrich Nietzsche", 1883, "Felsefe", 2),
    ("Sofie'nin Dünyası", "Jostein Gaarder", 1991, "Felsefe", 2),
    ("Saf Aklın Eleştirisi", "Immanuel Kant", 1781, "Felsefe", 1),
    ("Yöntem Üzerine Konuşma", "René Descartes", 1637, "Felsefe", 1),
    ("Sisifos Söyleni", "Albert Camus", 1942, "Felsefe", 1),
    ("İnsanın Anlam Arayışı", "Viktor E. Frankl", 1946, "Psikoloji", 2),
    ("Hızlı ve Yavaş Düşünme", "Daniel Kahneman", 2011, "Psikoloji", 2),
    ("Rüyaların Yorumu", "Sigmund Freud", 1899, "Psikoloji", 1),
    ("Sevme Sanatı", "Erich Fromm", 1956, "Psikoloji", 1),
    ("Akış", "Mihaly Csikszentmihalyi", 1990, "Psikoloji", 1),
    ("Ulusların Zenginliği", "Adam Smith", 1776, "Ekonomi", 1),
    ("Yirmi Birinci Yüzyılda Kapital", "Thomas Piketty", 2013, "Ekonomi", 1),
    ("Ulusların Düşüşü", "Daron Acemoğlu", 2012, "Ekonomi", 2),
    ("Freakonomics", "Steven D. Levitt", 2005, "Ekonomi", 1),
    ("Calculus", "Michael Spivak", 1967, "Matematik", 2),
    ("Introduction to Linear Algebra", "Gilbert Strang", 1993, "Matematik", 2),
    ("Fermat'nın Son Teoremi", "Simon Singh", 1997, "Matematik", 1),
    ("How to Solve It", "George Polya", 1945, "Matematik", 1),
    ("Safahat", "Mehmet Âkif Ersoy", 1911, "Şiir", 2),
    ("Memleketimden İnsan Manzaraları", "Nâzım Hikmet", 1966, "Şiir", 1),
    ("Otuz Beş Yaş", "Cahit Sıtkı Tarancı", 1946, "Şiir", 1),
    ("Sevda Sözleri", "Cemal Süreya", 1990, "Şiir", 1),
]


def odunc_olustur(nusha: NushaDB, uye: KullaniciDB, gun_once: int) -> OduncDB:
    """Nüshayı, `gun_once` gün önce ödünç verilmiş gibi kaydeder."""
    alis = datetime.now() - timedelta(days=gun_once)
    nusha.durum = "oduncte"
    return OduncDB(
        nusha=nusha,
        kullanici=uye,
        alis_tarihi=alis.isoformat(),
        son_iade_tarihi=(alis + timedelta(days=ODUNC_SURESI_GUN)).isoformat(),
    )


def tohumla() -> None:
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        if db.scalars(select(KullaniciDB)).first() is not None:
            print("Veritabanı boş değil, tohum verisi eklenmedi.")
            return
        simdi = datetime.now()
        kullanicilar = [
            KullaniciDB(
                kullanici_adi=ad,
                eposta=f"{ad}@example.com",
                sifre_ozeti=sifre_ozetle(sifre),
                rol=rol,
                olusturma_zamani=simdi.isoformat(),
            )
            for ad, sifre, rol in HESAPLAR
        ]
        # ISBN ve barkodlar sıra numarasından üretilen ÖRNEK değerlerdir.
        kitaplar = {
            baslik: KitapDB(
                baslik=baslik,
                yazar=yazar,
                isbn=f"978{sira:010d}",
                yayin_yili=yil,
                kategori=kategori,
                nushalar=[
                    NushaDB(barkod=f"KTU-{sira:03d}-{no}", durum="rafta")
                    for no in range(1, adet + 1)
                ],
            )
            for sira, (baslik, yazar, yil, kategori, adet) in enumerate(KITAPLAR, start=1)
        }
        db.add_all(kullanicilar)
        db.add_all(kitaplar.values())
        db.flush()  # kimlikler oluşsun; kayıt aşağıdaki tek commit ile kalıcı olur
        _, ayse, buse, zeynep = kullanicilar

        # Ayşe: biri gecikmiş üç ödünç (limiti dolu). Buse: süresi yaklaşan bir ödünç.
        db.add(odunc_olustur(kitaplar["Tutunamayanlar"].nushalar[0], ayse, gun_once=20))
        db.add(odunc_olustur(kitaplar["Sapiens"].nushalar[0], ayse, gun_once=5))
        db.add(odunc_olustur(kitaplar["Akış"].nushalar[0], ayse, gun_once=2))
        db.add(odunc_olustur(kitaplar["Kozmos"].nushalar[0], buse, gun_once=11))
        db.add(odunc_olustur(kitaplar["Design Patterns"].nushalar[0], zeynep, gun_once=4))
        db.add(odunc_olustur(kitaplar["Calculus"].nushalar[0], zeynep, gun_once=1))

        # Buse'nin geçmişte iade ettiği bir kitap.
        eski = odunc_olustur(kitaplar["İnce Memed"].nushalar[0], buse, gun_once=40)
        eski.durum = "iade_edildi"
        eski.iade_tarihi = (simdi - timedelta(days=30)).isoformat()
        eski.nusha.durum = "rafta"
        db.add(eski)

        # Buse, Ayşe'deki Sapiens için sırada bekliyor.
        db.add(
            RezervasyonDB(
                kitap=kitaplar["Sapiens"],
                kullanici_id=buse.id,
                olusturma_zamani=simdi.isoformat(),
            )
        )
        db.commit()
        print("Tohum verisi eklendi.")


if __name__ == "__main__":
    tohumla()
