import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { hataMetni, istekGonder } from '../api';
import { BilgiMesaji, HataMesaji, Yukleniyor } from '../bilesenler/Durumlar';
import { KitapFormu, type KitapAlanlari } from '../bilesenler/KitapFormu';
import { useOturum } from '../context/useOturum';
import { useVeri } from '../hooks/useVeri';
import type { Nusha, Odunc } from '../tipler';
import { gecikmisMi, tarihYaz } from '../yardimcilar';

const SEKMELER = [
  { ad: 'odunc', etiket: 'Ödünç ver' },
  { ad: 'iade', etiket: 'İade al' },
  { ad: 'kitap', etiket: 'Yeni kitap ekle' },
];

export function KutuphaneciPaneli() {
  const { token } = useOturum();
  const [parametreler, setParametreler] = useSearchParams();
  const sekme = parametreler.get('sekme') ?? 'odunc';
  // Kitap sayfasındaki "Ödünç ver" bağlantısı barkodu adresle gönderir.
  const [barkod, setBarkod] = useState(parametreler.get('barkod') ?? '');
  const [ara, setAra] = useState('');
  const [uyeNo, setUyeNo] = useState('');
  const [hata, setHata] = useState('');
  const [bilgi, setBilgi] = useState('');
  const { durum, yenile } = useVeri<Odunc[]>(
    (signal) => istekGonder('/oduncler', { token, signal }),
    [token],
  );

  async function calistir(islem: () => Promise<string>) {
    setHata('');
    setBilgi('');
    try {
      setBilgi(await islem());
      yenile();
    } catch (e) {
      setHata(hataMetni(e));
    }
  }

  function oduncVer(olay: FormEvent) {
    olay.preventDefault();
    void calistir(async () => {
      // API nüsha kimliği ister; görevli ise barkod okutur.
      const nusha = await istekGonder<Nusha>(
        `/nushalar/barkod/${encodeURIComponent(barkod.trim())}`,
        { token },
      );
      const odunc = await istekGonder<Odunc>('/oduncler', {
        metot: 'POST',
        token,
        govde: { nushaId: nusha.id, kullaniciId: Number(uyeNo) },
      });
      setBarkod('');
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
    setBilgi('Kitap eklendi.');
  }

  const aktifler = durum.tur === 'basarili' ? durum.veri.filter((o) => o.durum === 'aktif') : [];
  const gecikmisler = aktifler.filter(gecikmisMi);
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
              <td>{o.kitapBaslik}</td>
              <td>{o.barkod}</td>
              <td>
                {o.kullaniciAdi} ({o.kullaniciId})
              </td>
              <td>
                {tarihYaz(o.sonIadeTarihi)}{' '}
                {gecikmisMi(o) && <span className="etiket kirmizi">Gecikmiş</span>}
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
      <h1>Yönetim paneli</h1>
      {durum.tur === 'basarili' && (
        <ul className="ozet">
          <li className="kart">
            <strong>{aktifler.length}</strong> kitap ödünçte
          </li>
          <li className={gecikmisler.length > 0 ? 'kart gecikmis' : 'kart'}>
            <strong>{gecikmisler.length}</strong> gecikmiş ödünç
          </li>
        </ul>
      )}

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
          <p className="soluk">
            Barkod kitabın sayfasında (ör. KTU-004-1), üye no üyenin ekranında sağ üstte yazar.
          </p>
          <form className="satir" onSubmit={oduncVer}>
            <label>
              Barkod
              <input required value={barkod} onChange={(e) => setBarkod(e.target.value)} />
            </label>
            <label>
              Üye no
              <input
                required
                type="number"
                min={1}
                value={uyeNo}
                onChange={(e) => setUyeNo(e.target.value)}
              />
            </label>
            <button type="submit">Ödünç ver</button>
          </form>
        </section>
      )}

      {sekme === 'kitap' && (
        <section className="kart">
          <h2>Yeni kitap ekle</h2>
          <KitapFormu barkodIste dugme="Kitap ekle" kaydet={kitapEkle} />
        </section>
      )}

      {durum.tur === 'yukleniyor' && <Yukleniyor />}
      {durum.tur === 'hata' && <HataMesaji mesaj={durum.mesaj} />}
      {durum.tur === 'basarili' && sekme === 'odunc' && (
        <>
          <h2>Gecikmiş ödünçler</h2>
          {gecikmisler.length === 0 ? (
            <p className="bos">Gecikmiş ödünç yok.</p>
          ) : (
            tablo('Son iade tarihi geçenler', gecikmisler)
          )}
        </>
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
