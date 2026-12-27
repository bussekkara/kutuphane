import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { hataMetni, istekGonder } from '../api';
import { BilgiMesaji, HataMesaji, Yukleniyor } from '../bilesenler/Durumlar';
import { BOS_KITAP, KitapFormu, type KitapAlanlari } from '../bilesenler/KitapFormu';
import { OduncVerFormu } from '../bilesenler/OduncVerFormu';
import { PanelOzeti } from '../bilesenler/PanelOzeti';
import { RezervasyonListesi } from '../bilesenler/RezervasyonListesi';
import { useOturum } from '../context/useOturum';
import { useBaslik } from '../hooks/useBaslik';
import { useVeri } from '../hooks/useVeri';
import type { Nusha, Odunc, Rezervasyon } from '../tipler';
import { gecikmisMi, kalanGun, tarihYaz } from '../yardimcilar';

const SEKMELER = [
  { ad: 'odunc', etiket: 'Ödünç ver' },
  { ad: 'iade', etiket: 'İade al' },
  { ad: 'rezervasyon', etiket: 'Rezervasyonlar' },
  { ad: 'kitap', etiket: 'Yeni kitap ekle' },
];

// Özet kutularındaki simgelerin SVG yolları.
const CIZIM = {
  kitap: 'M12 6C9 4 6 4 2 4v14c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2Zm0 0v14',
  saat: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3 2',
  onay: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-4 9 3 3 5-6',
  sira: 'M4 6h16M4 12h16M4 18h10',
};

// Tablodaki son iade etiketi: gecikmişse kaç gün geçtiği, yaklaştıysa kaç gün kaldığı.
function IadeEtiketi({ odunc }: { odunc: Odunc }) {
  const gun = kalanGun(odunc.sonIadeTarihi);
  if (gecikmisMi(odunc)) {
    return <span className="etiket kirmizi">{Math.max(1, -gun)} gün gecikti</span>;
  }
  return gun <= 3 ? <span className="etiket turuncu">{gun} gün kaldı</span> : null;
}

export function KutuphaneciPaneli() {
  useBaslik('Yönetim paneli');
  const { token } = useOturum();
  const [parametreler, setParametreler] = useSearchParams();
  const sekme = parametreler.get('sekme') ?? 'odunc';
  const [ara, setAra] = useState('');
  const [hata, setHata] = useState('');
  const [bilgi, setBilgi] = useState('');
  const { durum, yenile } = useVeri<Odunc[]>(
    (signal) => istekGonder('/oduncler', { token, signal }),
    [token],
  );

  const { durum: rezDurumu, yenile: rezYenile } = useVeri<Rezervasyon[]>(
    (signal) => istekGonder('/rezervasyonlar', { token, signal }),
    [token],
  );

  const { durum: barkodDurumu, yenile: barkodYenile } = useVeri<{ barkod: string }>(
    (signal) => istekGonder('/nushalar/siradaki-barkod', { token, signal }),
    [token],
  );
  // Öneri alınamazsa kutu boş gelir, kütüphaneci kendi yazar.
  const siradakiBarkod = barkodDurumu.tur === 'basarili' ? barkodDurumu.veri.barkod : '';

  async function calistir(islem: () => Promise<string>) {
    setHata('');
    setBilgi('');
    try {
      setBilgi(await islem());
      yenile();
      rezYenile(); // iade ve ödünç, rezervasyonların durumunu da değiştirir
      return true;
    } catch (e) {
      setHata(hataMetni(e));
      return false;
    }
  }

  function oduncVer(barkod: string, uyeId: number) {
    return calistir(async () => {
      // API nüsha kimliği ister; görevli ise barkodu bilir.
      const nusha = await istekGonder<Nusha>(`/nushalar/barkod/${encodeURIComponent(barkod)}`, {
        token,
      });
      const odunc = await istekGonder<Odunc>('/oduncler', {
        metot: 'POST',
        token,
        govde: { nushaId: nusha.id, kullaniciId: uyeId },
      });
      return `${odunc.kitapBaslik}, ${odunc.kullaniciAdi} adlı üyeye verildi.`;
    });
  }

  function iadeAl(id: number) {
    void calistir(async () => {
      await istekGonder(`/oduncler/${id}/iade`, { metot: 'POST', token });
      return 'İade alındı.';
    });
  }

  async function kitapEkle({ barkod: ilkBarkod, ...a }: KitapAlanlari) {
    await istekGonder('/kitaplar', {
      metot: 'POST',
      token,
      govde: {
        ...a,
        yayinYili: Number(a.yayinYili),
        kapakUrl: a.kapakUrl.trim() || null,
        barkodlar: [ilkBarkod],
      },
    });
    setBilgi(`${a.baslik} eklendi. Barkodu: ${ilkBarkod}`);
    barkodYenile();
  }

  const aktifler = durum.tur === 'basarili' ? durum.veri.filter((o) => o.durum === 'aktif') : [];
  const gecikmisler = aktifler.filter(gecikmisMi);
  const rezSay = (d: Rezervasyon['durum']) =>
    rezDurumu.tur === 'basarili' ? rezDurumu.veri.filter((r) => r.durum === d).length : null;
  const oduncSay = (liste: Odunc[]) => (durum.tur === 'basarili' ? liste.length : null);
  const kutular = [
    { ad: 'kitap ödünçte', sayi: oduncSay(aktifler), sekme: 'iade', renk: 'mavi', cizim: CIZIM.kitap },
    {
      ad: 'gecikmiş ödünç',
      sayi: oduncSay(gecikmisler),
      sekme: 'odunc',
      renk: gecikmisler.length > 0 ? 'kirmizi' : 'mavi',
      cizim: CIZIM.saat,
    },
    { ad: 'teslim bekliyor', sayi: rezSay('hazir'), sekme: 'rezervasyon', renk: 'yesil', cizim: CIZIM.onay },
    { ad: 'sırada bekleyen', sayi: rezSay('bekliyor'), sekme: 'rezervasyon', renk: 'turuncu', cizim: CIZIM.sira },
  ];
  const aranan = ara.trim().toLocaleLowerCase('tr');
  const bulunanlar = aktifler.filter((o) =>
    `${o.kitapBaslik} ${o.barkod} ${o.kullaniciAdi}`.toLocaleLowerCase('tr').includes(aranan),
  );

  function sekmeSec(ad: string) {
    setHata('');
    setBilgi('');
    setParametreler({ sekme: ad });
  }

  const tablo = (baslik: string, satirlar: Odunc[]) => (
    <div className="tablo">
      <table>
        <caption>
          {baslik} ({satirlar.length})
        </caption>
        <thead>
          <tr>
            <th>Kitap</th>
            <th>Barkod</th>
            <th>Üye</th>
            <th>Son iade</th>
            <th>İşlem</th>
          </tr>
        </thead>
        <tbody>
          {satirlar.map((o) => (
            <tr key={o.id} className={gecikmisMi(o) ? 'gecikmis' : ''}>
              <td>
                <strong>{o.kitapBaslik}</strong>
              </td>
              <td className="barkod">{o.barkod}</td>
              <td>
                {o.kullaniciAdi} <small className="soluk">no: {o.kullaniciId}</small>
              </td>
              <td>
                {tarihYaz(o.sonIadeTarihi)} <IadeEtiketi odunc={o} />
              </td>
              <td>
                <button onClick={() => iadeAl(o.id)}>İade al</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      <section className="karsilama">
        <h1>Yönetim paneli</h1>
        <PanelOzeti kutular={kutular} sec={sekmeSec} />
      </section>

      <div className="turler" role="group" aria-label="Panel bölümleri">
        {SEKMELER.map((s) => (
          <button key={s.ad} aria-pressed={s.ad === sekme} onClick={() => sekmeSec(s.ad)}>
            {s.etiket}
          </button>
        ))}
      </div>
      <HataMesaji mesaj={hata} />
      <BilgiMesaji mesaj={bilgi} />

      {sekme === 'odunc' && (
        <section className="kart">
          <h2>Ödünç ver</h2>
          {/* Kitap sayfasındaki "Ödünç ver" bağlantısı barkodu adresle gönderir. */}
          <OduncVerFormu ilkBarkod={parametreler.get('barkod') ?? ''} oduncVer={oduncVer} />
        </section>
      )}

      {sekme === 'rezervasyon' && <RezervasyonListesi durum={rezDurumu} />}

      {sekme === 'kitap' && (
        <section className="kart kitap-ekle">
          <h2>Yeni kitap ekle</h2>
          {/* key: yeni öneri gelince form onunla baştan açılır. */}
          <KitapFormu
            key={siradakiBarkod}
            barkodIste
            ilk={{ ...BOS_KITAP, barkod: siradakiBarkod }}
            dugme="Kitap ekle"
            kaydet={kitapEkle}
          />
        </section>
      )}

      {durum.tur === 'yukleniyor' && <Yukleniyor />}
      {durum.tur === 'hata' && <HataMesaji mesaj={durum.mesaj} />}
      {durum.tur === 'basarili' && sekme === 'odunc' && (
        <section className="kart">
          <h2>Gecikmiş ödünçler</h2>
          {gecikmisler.length === 0 ? (
            <p className="bos">Gecikmiş ödünç yok.</p>
          ) : (
            tablo('Son iade tarihi geçenler', gecikmisler)
          )}
        </section>
      )}
      {durum.tur === 'basarili' && sekme === 'iade' && (
        <section className="kart">
          <h2>İade al</h2>
          <label className="dar-alan">
            Kitap, barkod ya da üye adı
            <input type="search" value={ara} onChange={(e) => setAra(e.target.value)} />
          </label>
          {bulunanlar.length === 0 ? (
            <p className="bos">Eşleşen ödünç yok.</p>
          ) : (
            tablo('Ödünçteki kitaplar', bulunanlar)
          )}
        </section>
      )}
    </>
  );
}
