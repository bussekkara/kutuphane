import os

os.environ["SECRET_KEY"] = "yalniz-testlerde-kullanilan-uzun-bir-anahtar"

from datetime import datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.guvenlik import sifre_ozetle, token_uret
from app.hiz_siniri import hiz_siniri_deposu
from app.main import app
from app.orm_modeller import KullaniciDB
from app.veritabani import Base, get_db, sqlite_yazma_kilidi_uygula


@pytest.fixture
def oturum(tmp_path):
    """Her test boş, geçici bir veritabanı alır."""
    engine = create_engine(
        f"sqlite:///{tmp_path}/test.db", connect_args={"check_same_thread": False}
    )
    sqlite_yazma_kilidi_uygula(engine)
    Base.metadata.create_all(engine)
    yield sessionmaker(bind=engine)
    engine.dispose()


@pytest.fixture
def client(oturum):
    def get_db_gecersiz_kil():
        with oturum() as db:
            yield db

    app.dependency_overrides[get_db] = get_db_gecersiz_kil
    hiz_siniri_deposu.clear()
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def hesap(oturum):
    """Kullanıcı oluşturur; (id, Authorization başlığı) döndürür."""

    def olustur(ad: str, rol: str = "uye"):
        with oturum() as db:
            kullanici = KullaniciDB(
                kullanici_adi=ad,
                eposta=f"{ad}@example.com",
                sifre_ozeti=sifre_ozetle("Deneme123"),
                rol=rol,
                olusturma_zamani=datetime.now().isoformat(),
            )
            db.add(kullanici)
            db.commit()
            return kullanici.id, {"Authorization": f"Bearer {token_uret(kullanici)}"}

    return olustur


@pytest.fixture
def gorevli(hesap):
    return hesap("gorevli", "kutuphaneci")[1]


@pytest.fixture
def kitap_ekle(client, gorevli):
    def ekle(no: int = 1, nusha: int = 1, **alanlar):
        govde = {
            "baslik": f"Kitap {no}",
            "yazar": "Yazar",
            "isbn": f"isbn-{no}",
            "yayinYili": 2000,
            "kategori": "Roman",
            "barkodlar": [f"B{no}-{i}" for i in range(nusha)],
        } | alanlar
        cevap = client.post("/kitaplar", json=govde, headers=gorevli)
        assert cevap.status_code == 201, cevap.text
        return cevap.json()

    return ekle
