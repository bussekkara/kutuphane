from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta

import pytest
from sqlalchemy.exc import IntegrityError

from app.orm_modeller import OduncDB


def odunc_ver(client, gorevli, nusha_id, kullanici_id):
    return client.post("/oduncler", headers=gorevli,
                       json={"nushaId": nusha_id, "kullaniciId": kullanici_id})


def test_ayni_nusha_iki_kez_409(client, hesap, gorevli, kitap_ekle):
    nusha = kitap_ekle()["nushalar"][0]["id"]
    ayse, _ = hesap("ayse")
    can, _ = hesap("can")
    assert odunc_ver(client, gorevli, nusha, ayse).status_code == 201
    assert odunc_ver(client, gorevli, nusha, can).status_code == 409


def test_kismi_indeks_veritabaninda_da_engeller(client, hesap, gorevli, kitap_ekle, oturum):
    nusha = kitap_ekle()["nushalar"][0]["id"]
    ayse, _ = hesap("ayse")
    odunc_ver(client, gorevli, nusha, ayse)
    with oturum() as db, pytest.raises(IntegrityError):
        db.add(OduncDB(nusha_id=nusha, kullanici_id=ayse,
                       alis_tarihi="x", son_iade_tarihi="y"))
        db.commit()


def test_dorduncu_odunc_409(client, hesap, gorevli, kitap_ekle):
    nushalar = kitap_ekle(nusha=4)["nushalar"]
    ayse, _ = hesap("ayse")
    kodlar = [odunc_ver(client, gorevli, n["id"], ayse).status_code for n in nushalar]
    assert kodlar == [201, 201, 201, 409]


def test_iade_kaydi_saklar_nusha_rafta(client, hesap, gorevli, kitap_ekle):
    kitap = kitap_ekle()
    ayse, baslik = hesap("ayse")
    odunc = odunc_ver(client, gorevli, kitap["nushalar"][0]["id"], ayse).json()
    iade = client.post(f"/oduncler/{odunc['id']}/iade", headers=gorevli)
    assert iade.status_code == 200
    assert iade.json()["iadeTarihi"] is not None
    assert client.get("/oduncler/benim", headers=baslik).json()[0]["durum"] == "iade_edildi"
    assert client.get(f"/kitaplar/{kitap['id']}").json()["raftaSayisi"] == 1
    assert client.post(f"/oduncler/{odunc['id']}/iade", headers=gorevli).status_code == 409


def test_rezervasyon_akisi(client, hesap, gorevli, kitap_ekle):
    kitap = kitap_ekle()
    ali, _ = hesap("ali")
    _, ayse = hesap("ayse")
    istek = {"kitapId": kitap["id"]}
    # Rafta nüsha varken rezervasyon yapılamaz.
    assert client.post("/rezervasyonlar", json=istek, headers=ayse).status_code == 409
    odunc = odunc_ver(client, gorevli, kitap["nushalar"][0]["id"], ali).json()
    assert client.post("/rezervasyonlar", json=istek, headers=ayse).status_code == 201
    assert client.post("/rezervasyonlar", json=istek, headers=ayse).status_code == 409
    client.post(f"/oduncler/{odunc['id']}/iade", headers=gorevli)
    rezervasyon = client.get("/rezervasyonlar/benim", headers=ayse).json()[0]
    assert rezervasyon["durum"] == "hazir"
    # Sayfadaki kapak için kitabın bilgileri de gelir.
    assert (rezervasyon["yazar"], rezervasyon["kategori"]) == ("Yazar", "Roman")
    assert rezervasyon["kapakUrl"] is None


def test_elindeki_kitabi_rezerve_edemez_409(client, hesap, gorevli, kitap_ekle):
    kitap = kitap_ekle()
    ayse, baslik = hesap("ayse")
    can, _ = hesap("can")
    nusha = kitap["nushalar"][0]["id"]
    istek = {"kitapId": kitap["id"]}
    odunc = odunc_ver(client, gorevli, nusha, ayse).json()
    cevap = client.post("/rezervasyonlar", json=istek, headers=baslik)
    assert cevap.status_code == 409
    assert cevap.json()["detail"] == "Bu kitap zaten sizde"
    # İade ettikten sonra kitap başkasına geçerse yeniden sıraya girebilir.
    client.post(f"/oduncler/{odunc['id']}/iade", headers=gorevli)
    odunc_ver(client, gorevli, nusha, can)
    assert client.post("/rezervasyonlar", json=istek, headers=baslik).status_code == 201


def test_kutuphaneci_suren_rezervasyonlari_gorur(client, hesap, gorevli, kitap_ekle):
    kitaplar = [kitap_ekle(1), kitap_ekle(2)]
    ali, _ = hesap("ali")
    _, ayse = hesap("ayse")
    _, can = hesap("can")
    oduncler = [
        client.post("/oduncler", headers=gorevli,
                    json={"nushaId": k["nushalar"][0]["id"], "kullaniciId": ali}).json()
        for k in kitaplar
    ]

    def rezerve_et(kitap, uye):
        return client.post("/rezervasyonlar", json={"kitapId": kitap["id"]}, headers=uye).json()

    rezerve_et(kitaplar[0], ayse)
    rezerve_et(kitaplar[1], can)
    iptal = rezerve_et(kitaplar[1], ayse)
    client.delete(f"/rezervasyonlar/{iptal['id']}", headers=ayse)  # listede görünmemeli
    client.post(f"/oduncler/{oduncler[1]['id']}/iade", headers=gorevli)  # can'ınki hazır olur

    assert client.get("/rezervasyonlar").status_code == 401
    assert client.get("/rezervasyonlar", headers=ayse).status_code == 403
    liste = client.get("/rezervasyonlar", headers=gorevli).json()
    assert [(r["kullaniciAdi"], r["kitapBaslik"], r["durum"]) for r in liste] == [
        ("can", "Kitap 2", "hazir"),
        ("ayse", "Kitap 1", "bekliyor"),
    ]


def test_uzatma_bir_kez(client, hesap, gorevli, kitap_ekle):
    nusha = kitap_ekle()["nushalar"][0]["id"]
    ayse, baslik = hesap("ayse")
    _, can = hesap("can")
    odunc = odunc_ver(client, gorevli, nusha, ayse).json()
    yol = f"/oduncler/{odunc['id']}/uzat"
    assert client.post(yol, headers=can).status_code == 403
    yeni = client.post(yol, headers=baslik).json()["sonIadeTarihi"]
    fark = datetime.fromisoformat(yeni) - datetime.fromisoformat(odunc["sonIadeTarihi"])
    assert fark == timedelta(days=7)
    assert client.post(yol, headers=baslik).status_code == 409


def test_gecikmis_filtresi(client, hesap, gorevli, kitap_ekle, oturum):
    nusha = kitap_ekle()["nushalar"][0]["id"]
    ayse, _ = hesap("ayse")
    odunc = odunc_ver(client, gorevli, nusha, ayse).json()
    assert client.get("/oduncler?gecikmis=true", headers=gorevli).json() == []
    with oturum() as db:
        db.get(OduncDB, odunc["id"]).son_iade_tarihi = "2000-01-01T00:00:00"
        db.commit()
    assert len(client.get("/oduncler?gecikmis=true", headers=gorevli).json()) == 1


def test_eszamanli_odunc_yalniz_biri_201(client, hesap, gorevli, kitap_ekle):
    nusha = kitap_ekle()["nushalar"][0]["id"]
    uyeler = [hesap("ayse")[0], hesap("can")[0]]
    with ThreadPoolExecutor(max_workers=2) as havuz:
        cevaplar = list(havuz.map(lambda u: odunc_ver(client, gorevli, nusha, u), uyeler))
    assert sorted(c.status_code for c in cevaplar) == [201, 409]


def test_uye_arama_aktif_odunc_sayisini_verir(client, hesap, gorevli, kitap_ekle):
    nushalar = kitap_ekle(nusha=2)["nushalar"]
    ayse, _ = hesap("ayse")
    hesap("aysenur")
    hesap("can")
    oduncler = [
        client.post("/oduncler", headers=gorevli,
                    json={"nushaId": n["id"], "kullaniciId": ayse}).json()
        for n in nushalar
    ]
    client.post(f"/oduncler/{oduncler[0]['id']}/iade", headers=gorevli)  # sayılmamalı
    sonuc = client.get("/uyeler?q=ayse", headers=gorevli).json()
    assert [(u["kullaniciAdi"], u["aktifOdunc"]) for u in sonuc] == [("ayse", 1), ("aysenur", 0)]
    assert set(sonuc[0]) == {"id", "kullaniciAdi", "aktifOdunc"}  # e-posta sızmaz
    assert client.get("/uyeler?q=gorevli", headers=gorevli).json() == []
