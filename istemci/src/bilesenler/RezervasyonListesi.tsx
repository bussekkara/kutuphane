import { Link } from 'react-router';
import type { VeriDurumu } from '../hooks/useVeri';
import type { Rezervasyon } from '../tipler';
import { tarihYaz } from '../yardimcilar';
import { HataMesaji, Yukleniyor } from './Durumlar';
import { KitapKapagi } from './KitapKapagi';

// Kütüphaneci panelindeki sekme: süren rezervasyonlar, teslim bekleyenler en üstte.
export function RezervasyonListesi({ durum }: { durum: VeriDurumu<Rezervasyon[]> }) {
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
                    <div className="kitap-hucre">
                      <KitapKapagi {...r} baslik={r.kitapBaslik} />
                      <div>
                        <Link to={`/kitaplar/${r.kitapId}`}>{r.kitapBaslik}</Link>
                        <p className="soluk">{r.yazar}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <strong>{r.kullaniciAdi}</strong>
                  </td>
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
