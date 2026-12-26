import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { hataMetni, istekGonder } from '../api';
import { BilgiMesaji, HataMesaji, Yukleniyor } from '../bilesenler/Durumlar';
import { KitapFormu, type KitapAlanlari } from '../bilesenler/KitapFormu';
import { KitapKapagi } from '../bilesenler/KitapKapagi';
import { RafEtiketi } from '../bilesenler/RafEtiketi';
import { RezervasyonKutusu } from '../bilesenler/RezervasyonKutusu';
import { useOturum } from '../context/useOturum';
import { useBaslik } from '../hooks/useBaslik';
import { useRezervasyonlarim } from '../hooks/useRezervasyonlarim';
import { useVeri } from '../hooks/useVeri';
import type { KitapDetay } from '../tipler';

const NUSHA_DURUMU = {
  rafta: { ad: 'Rafta', renk: 'yesil' },
  oduncte: { ad: 'Ödünçte', renk: 'turuncu' },
  kayip: { ad: 'Kayıp', renk: 'kirmizi' },
};

export function KitapDetaySayfasi() {
  const { id } = useParams();
  const git = useNavigate();
  // Katalogdan gelindiyse arama, tür ve sayfa (ör. "?q=ali&sayfa=2"); yoksa boş.
  const { state } = useLocation();
  const katalogAdresi = `/${state?.katalog ?? ''}`;
  const { kullanici, token } = useOturum();
  const [hata, setHata] = useState('');
  const [bilgi, setBilgi] = useState('');
  // null: kütüphaneci dokunmadı, önerilen barkod görünür.
  const [barkod, setBarkod] = useState<string | null>(null);
  const rezervasyonlar = useRezervasyonlarim();
  const { durum, yenile } = useVeri<KitapDetay>(
    (signal) => istekGonder(`/kitaplar/${id}`, { signal }),
    [id],
  );

  useBaslik(durum.tur === 'basarili' ? durum.veri.baslik : 'Kitap');

  const gorevli = kullanici?.rol === 'kutuphaneci';
  const { durum: oneri, yenile: oneriYenile } = useVeri<{ barkod: string }>(
    (signal) =>
      gorevli
        ? istekGonder(`/nushalar/siradaki-barkod?kitap_id=${id}`, { token, signal })
        : Promise.resolve({ barkod: '' }),
    [id, gorevli, token],
  );
  const yeniBarkod = barkod ?? (oneri.tur === 'basarili' ? oneri.veri.barkod : '');

  if (durum.tur === 'yukleniyor') return <Yukleniyor />;
  if (durum.tur === 'hata') return <HataMesaji mesaj={durum.mesaj} />;
  const kitap = durum.veri;

  async function calistir(islem: () => Promise<unknown>, mesaj: string) {
    setHata('');
    setBilgi('');
    try {
      await islem();
      setBilgi(mesaj);
      yenile();
      oneriYenile();
    } catch (e) {
      setHata(hataMetni(e));
    }
  }

  async function guncelle(a: KitapAlanlari) {
    await istekGonder(`/kitaplar/${id}`, {
      metot: 'PUT',
      token,
      govde: {
        ...a,
        yayinYili: Number(a.yayinYili),
        kapakUrl: a.kapakUrl.trim() || null,
      },
    });
    setBilgi('Kitap güncellendi.');
    yenile();
  }

  async function sil() {
    if (!window.confirm('Kitap silinsin mi?')) return;
    try {
      await istekGonder(`/kitaplar/${id}`, { metot: 'DELETE', token });
      git(katalogAdresi);
    } catch (e) {
      setHata(hataMetni(e));
    }
  }

  return (
    <>
      <p>
        <Link to={katalogAdresi}>← Kataloğa dön</Link>
      </p>
      <section className="kart detay">
        <KitapKapagi {...kitap} />
        <div>
          <h1>{kitap.baslik}</h1>
          <p className="soluk">{kitap.yazar}</p>
          <RafEtiketi raftaSayisi={kitap.raftaSayisi} />
          <dl>
            <dt>Tür</dt>
            <dd>{kitap.kategori}</dd>
            <dt>Yayın yılı</dt>
            <dd>{kitap.yayinYili}</dd>
            <dt>ISBN</dt>
            <dd>{kitap.isbn}</dd>
            <dt>Toplam nüsha</dt>
            <dd>{kitap.nushalar.length}</dd>
          </dl>
          <RezervasyonKutusu
            kitap={kitap}
            rezervasyon={rezervasyonlar.kitapIcin(kitap.id)}
            degisti={() => {
              rezervasyonlar.yenile();
              yenile();
            }}
          />
        </div>
      </section>
      <HataMesaji mesaj={hata} />
      <BilgiMesaji mesaj={bilgi} />

      <div className="tablo">
        <table>
          <caption>Nüshalar</caption>
          <thead>
            <tr>
              <th>Barkod</th>
              <th>Durum</th>
              {gorevli && <th>İşlem</th>}
            </tr>
          </thead>
          <tbody>
            {kitap.nushalar.map((n) => (
              <tr key={n.id}>
                <td>{n.barkod}</td>
                <td>
                  <span className={`etiket ${NUSHA_DURUMU[n.durum].renk}`}>
                    {NUSHA_DURUMU[n.durum].ad}
                  </span>
                </td>
                {gorevli && (
                  <td>
                    {n.durum === 'rafta' && (
                      <>
                        <Link
                          className="dugme vurgu"
                          to={`/kutuphaneci?barkod=${encodeURIComponent(n.barkod)}`}
                        >
                          Ödünç ver
                        </Link>{' '}
                      </>
                    )}
                    {n.durum !== 'oduncte' && (
                      <>
                        <button
                          onClick={() =>
                            calistir(
                              () =>
                                istekGonder(`/nushalar/${n.id}`, {
                                  metot: 'PUT',
                                  token,
                                  govde: {
                                    barkod: n.barkod,
                                    durum: n.durum === 'kayip' ? 'rafta' : 'kayip',
                                  },
                                }),
                              'Nüsha güncellendi.',
                            )
                          }
                        >
                          {n.durum === 'kayip' ? 'Rafa koy' : 'Kayıp işaretle'}
                        </button>{' '}
                        <button
                          onClick={() =>
                            calistir(
                              () => istekGonder(`/nushalar/${n.id}`, { metot: 'DELETE', token }),
                              'Nüsha silindi.',
                            )
                          }
                        >
                          Sil
                        </button>
                      </>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {gorevli && (
        <section className="kart">
          <h2>Nüsha ekle</h2>
          <form
            className="satir"
            onSubmit={(e) => {
              e.preventDefault();
              void calistir(async () => {
                await istekGonder(`/kitaplar/${id}/nushalar`, {
                  metot: 'POST',
                  token,
                  govde: { barkod: yeniBarkod },
                });
                setBarkod(null);
              }, 'Nüsha eklendi.');
            }}
          >
            <label>
              Barkod
              <input required value={yeniBarkod} onChange={(e) => setBarkod(e.target.value)} />
            </label>
            <button type="submit">Ekle</button>
          </form>

          <h2>Kitabı düzenle</h2>
          <KitapFormu
            key={kitap.id}
            dugme="Kaydet"
            kaydet={guncelle}
            ilk={{
              ...kitap,
              yayinYili: String(kitap.yayinYili),
              kapakUrl: kitap.kapakUrl ?? '',
              barkod: '',
            }}
          />
          <button className="tehlike" onClick={sil}>
            Kitabı sil
          </button>
        </section>
      )}
    </>
  );
}
