def test_ziyaretci_katalogu_gorur(client, kitap_ekle):
    kitap_ekle()
    assert client.get("/kitaplar").status_code == 200


def test_uye_kitap_ekleyemez_403(client, hesap):
    _, uye = hesap("ayse")
    govde = {"baslik": "A", "yazar": "B", "isbn": "1", "yayinYili": 2000,
             "kategori": "C", "barkodlar": ["x"]}
    assert client.post("/kitaplar", json=govde, headers=uye).status_code == 403


def test_tokensiz_rezervasyon_401(client):
    assert client.post("/rezervasyonlar", json={"kitapId": 1}).status_code == 401


def test_gecersiz_token_401(client):
    baslik = {"Authorization": "Bearer bozuk"}
    assert client.get("/oduncler/benim", headers=baslik).status_code == 401


def test_uye_odunc_listesini_goremez_403(client, hesap):
    _, uye = hesap("ayse")
    assert client.get("/oduncler", headers=uye).status_code == 403


def test_uye_aramasi_yalniz_kutuphaneciye_acik(client, hesap, gorevli):
    _, uye = hesap("ayse")
    adres = "/uyeler?q=ayse"
    assert client.get(adres).status_code == 401
    assert client.get(adres, headers=uye).status_code == 403
    assert client.get(adres, headers=gorevli).status_code == 200


def test_baskasinin_rezervasyonunu_iptal_403(client, hesap, gorevli, kitap_ekle):
    kitap = kitap_ekle()
    ali_id, _ = hesap("ali")
    _, ayse = hesap("ayse")
    _, can = hesap("can")
    client.post("/oduncler", headers=gorevli,
                json={"nushaId": kitap["nushalar"][0]["id"], "kullaniciId": ali_id})
    rez = client.post("/rezervasyonlar", json={"kitapId": kitap["id"]}, headers=ayse).json()
    assert client.delete(f"/rezervasyonlar/{rez['id']}", headers=can).status_code == 403
    assert client.delete(f"/rezervasyonlar/{rez['id']}", headers=ayse).status_code == 204


def test_kayit_giris_ve_sifre_donmez(client):
    veri = {"kullaniciAdi": "zeynep", "eposta": "z@example.com", "sifre": "Parola123"}
    cevap = client.post("/auth/kayit", json=veri)
    assert cevap.status_code == 201
    assert cevap.json()["rol"] == "uye"
    assert "sifre" not in cevap.text
    assert client.post("/auth/kayit", json=veri).status_code == 409
    giris = client.post("/auth/token", data={"username": "zeynep", "password": "Parola123"})
    baslik = {"Authorization": f"Bearer {giris.json()['access_token']}"}
    assert client.get("/auth/ben", headers=baslik).json()["kullaniciAdi"] == "zeynep"


def test_gecersiz_eposta_422(client):
    veri = {"kullaniciAdi": "zeynep", "sifre": "Parola123"}
    for kotu in ("zeynep", "zeynep@gmail", "büşra@gmail.com", "a b@gmail.com"):
        assert client.post("/auth/kayit", json={**veri, "eposta": kotu}).status_code == 422
    iyi = {**veri, "eposta": " zeynep.k+1@ogr.ktu.edu.tr "}
    assert client.post("/auth/kayit", json=iyi).json()["eposta"] == "zeynep.k+1@ogr.ktu.edu.tr"


def test_giris_hiz_siniri_429(client):
    veri = {"username": "yok", "password": "yanlis"}
    kodlar = [client.post("/auth/token", data=veri).status_code for _ in range(6)]
    assert kodlar == [401] * 5 + [429]
