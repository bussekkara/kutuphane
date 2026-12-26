import { Link } from 'react-router';
import { istekGonder } from '../api';
import { useOturum } from '../context/useOturum';
import { useVeri } from '../hooks/useVeri';
import type { Rezervasyon } from '../tipler';
import { tarihYaz } from '../yardimcilar';
import { HataMesaji, Yukleniyor } from './Durumlar';

// Kütüphaneci panelindeki sekme: süren rezervasyonlar, teslim bekleyenler en üstte.
export function RezervasyonListesi() {
  const { token } = useOturum();
  const { durum } = useVeri<Rezervasyon[]>(
    (signal) => istekGonder('/rezervasyonlar', { token, signal }),
    [token],
  );

  if (durum.tur === 'yukleniyor') return <Yukleniyor />;
  if (durum.tur === 'hata') return <HataMesaji mesaj={durum.mesaj} />;

  return (
    <section className="kart">
      <h2>Rezervasyonlar</h2>
      {durum.veri.length === 0 ? (
        <p className="bos">Süren rezervasyon yok.</p>
      ) : (
        <div className="tablo">
          <table>
            <caption>Süren rezervasyonlar ({durum.veri.length})</caption>
            <thead>
              <tr>
                <th>Kitap</th>
                <th>Üye</th>
                <th>Rezerve tarihi</th>
                <th>Durum</th>
              </tr>
            </thead>
            <tbody>
              {durum.veri.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link to={`/kitaplar/${r.kitapId}`}>{r.kitapBaslik}</Link>
                  </td>
                  <td>{r.kullaniciAdi}</td>
                  <td>{tarihYaz(r.olusturmaZamani)}</td>
                  <td>
                    {r.durum === 'hazir' ? (
                      <span className="etiket yesil">Hazır, üye teslim alacak</span>
                    ) : (
                      <span className="etiket turuncu">Sırada</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
