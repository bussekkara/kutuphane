from fastapi.testclient import TestClient

from app.depo import get_depo
from app.main import app


def test_kategori_filtresi_ve_sayfalama(client, kitap_ekle):
    for no in range(1, 4):
        kitap_ekle(no)
    kitap_ekle(4, kategori="Tarih")
    assert len(client.get("/kitaplar?kategori=Roman&boyut=2").json()) == 2
    assert len(client.get("/kitaplar?kategori=Roman&boyut=2&sayfa=2").json()) == 1
    assert client.get("/kitaplar/kategoriler").json() == ["Roman", "Tarih"]


def test_arama(client, kitap_ekle):
    kitap_ekle(1, baslik="Kozmos")
    kitap_ekle(2, yazar="Sagan")
    assert client.get("/kitaplar?q=ozm").json()[0]["baslik"] == "Kozmos"
    assert len(client.get("/kitaplar?q=Sagan").json()) == 1
    assert client.get("/kitaplar?q=%25").json() == []  # % joker sayılmaz
    assert client.get("/kitaplar?q=" + "a" * 101).status_code == 422


def test_kitap_sayisi_suzgece_uyar(client, kitap_ekle):
    def say(ek=""):
        return client.get(f"/kitaplar/sayi{ek}").json()["toplam"]

    assert say() == 0
    kitap_ekle(1, baslik="Kozmos", nusha=3)  # nüsha sayısı toplamı şişirmemeli
    kitap_ekle(2, baslik="Kozmik", kategori="Bilim")
    kitap_ekle(3)
    assert say() == 3
    assert say("?kategori=Roman") == 2
    assert say("?q=Koz") == 2
    assert say("?q=Koz&kategori=Bilim") == 1
    assert say("?q=yok") == 0


def test_tekrarlanan_isbn_409(client, gorevli, kitap_ekle):
    kitap_ekle(1)
    govde = {"baslik": "A", "yazar": "B", "isbn": "isbn-1", "yayinYili": 2000,
             "kategori": "C", "barkodlar": ["yeni"]}
    assert client.post("/kitaplar", json=govde, headers=gorevli).status_code == 409


def test_kapak_adresi_istege_bagli_ve_denetlenir(client, gorevli, kitap_ekle):
    kitap = kitap_ekle()
    assert kitap["kapakUrl"] is None
    adres = f"/kitaplar/{kitap['id']}"
    govde = {"baslik": "A", "yazar": "B", "isbn": "1", "yayinYili": 2000, "kategori": "C"}
    for kotu in ("javascript:alert(1)", "http://ornek.com/a.jpg", "/kapaklar/../a.jpg"):
        cevap = client.put(adres, json={**govde, "kapakUrl": kotu}, headers=gorevli)
        assert cevap.status_code == 422
    for iyi in ("https://ornek.com/a.jpg", "/kapaklar/123.jpg"):
        cevap = client.put(adres, json={**govde, "kapakUrl": iyi}, headers=gorevli)
        assert cevap.json()["kapakUrl"] == iyi


def test_siradaki_barkod(client, hesap, gorevli, kitap_ekle):
    def oneri(ek=""):
        return client.get(f"/nushalar/siradaki-barkod{ek}", headers=gorevli).json()["barkod"]

    assert oneri() == "KTU-001-1"
    kitap = kitap_ekle(1, barkodlar=["KTU-009-1", "KTU-009-10"])
    baska = kitap_ekle(2, barkodlar=["ozel-barkod"])  # kalıba uymayan barkod bozmaz
    assert oneri() == "KTU-010-1"
    assert oneri(f"?kitap_id={kitap['id']}") == "KTU-009-11"
    assert oneri(f"?kitap_id={baska['id']}") == "KTU-010-1"
    adres = "/nushalar/siradaki-barkod"
    assert client.get(adres + "?kitap_id=999", headers=gorevli).status_code == 404
    assert client.get(adres).status_code == 401
    assert client.get(adres, headers=hesap("ayse")[1]).status_code == 403


def test_odunc_gecmisi_olan_kitap_silinemez(client, hesap, gorevli, kitap_ekle):
    kitap = kitap_ekle()
    ayse, _ = hesap("ayse")
    client.post("/oduncler", headers=gorevli,
                json={"nushaId": kitap["nushalar"][0]["id"], "kullaniciId": ayse})
    assert client.delete(f"/kitaplar/{kitap['id']}", headers=gorevli).status_code == 409
    bos = kitap_ekle(2)
    assert client.delete(f"/kitaplar/{bos['id']}", headers=gorevli).status_code == 204


def test_guvenlik_basliklari(client):
    basliklar = client.get("/kitaplar").headers
    for ad in ("content-security-policy", "x-content-type-options", "x-frame-options",
               "referrer-policy", "permissions-policy", "strict-transport-security"):
        assert ad in basliklar
    assert "content-security-policy" not in client.get("/docs").headers


def test_buyuk_govde_413(client):
    cevap = client.post("/auth/kayit", content=b"x" * 1_000_001)
    assert cevap.status_code == 413


def test_beklenmeyen_hata_ayrinti_sizdirmaz(client):
    def bozuk_depo():
        raise RuntimeError("gizli ayrıntı")

    app.dependency_overrides[get_depo] = bozuk_depo
    cevap = TestClient(app, raise_server_exceptions=False).get("/kitaplar")
    assert cevap.status_code == 500
    assert "gizli" not in cevap.text
