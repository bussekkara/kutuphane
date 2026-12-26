import { useState, type FormEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { istekGonder } from '../api';
import { HataMesaji, Yukleniyor } from '../bilesenler/Durumlar';
import { KitapKapagi } from '../bilesenler/KitapKapagi';
import { RafEtiketi } from '../bilesenler/RafEtiketi';
import { RezervasyonKutusu } from '../bilesenler/RezervasyonKutusu';
import { useBaslik } from '../hooks/useBaslik';
import { useRezervasyonlarim } from '../hooks/useRezervasyonlarim';
import { useVeri } from '../hooks/useVeri';
import type { Kitap } from '../tipler';

const BOYUT = 12;

export function KatalogSayfasi() {
  // Süzgeçler URL'de: sayfa yenilenince ya da bağlantı paylaşılınca korunur.
  const [parametreler, setParametreler] = useSearchParams();
  const kategori = parametreler.get('kategori') ?? '';
  const q = parametreler.get('q') ?? '';
  const sayfa = Math.max(1, Number(parametreler.get('sayfa')) || 1);
  const { search } = useLocation();
  useBaslik(q ? `“${q}” araması` : kategori || 'Katalog');
  const [arama, setArama] = useState(q);

  const rezervasyonlar = useRezervasyonlarim();

  // Kitaplar ve toplam sayı birlikte istenir, ekranda birbirini tutmayan bilgi kalmaz.
  const { durum, yenile } = useVeri<{ kitaplar: Kitap[]; toplam: number }>(
    async (signal) => {
      const suzgec = new URLSearchParams();
      if (kategori) suzgec.set('kategori', kategori);
      if (q) suzgec.set('q', q);
      const [kitaplar, { toplam }] = await Promise.all([
        istekGonder<Kitap[]>(`/kitaplar?sayfa=${sayfa}&boyut=${BOYUT}&${suzgec}`, { signal }),
        istekGonder<{ toplam: number }>(`/kitaplar/sayi?${suzgec}`, { signal }),
      ]);
      return { kitaplar, toplam };
    },
    [kategori, q, sayfa],
  );
  const { durum: kategoriler } = useVeri<string[]>(
    (signal) => istekGonder('/kitaplar/kategoriler', { signal }),
    [],
  );

  const toplam = durum.tur === 'basarili' ? durum.veri.toplam : 0;
  const sayfaSayisi = Math.max(1, Math.ceil(toplam / BOYUT));

  function suz(yeni: { kategori?: string; q?: string; sayfa?: number }) {
    const sonuc = { kategori, q, sayfa: 1, ...yeni };
    const sorgu = new URLSearchParams();
    if (sonuc.kategori) sorgu.set('kategori', sonuc.kategori);
    if (sonuc.q) sorgu.set('q', sonuc.q);
    if (sonuc.sayfa > 1) sorgu.set('sayfa', String(sonuc.sayfa));
    setParametreler(sorgu);
  }

  function ara(olay: FormEvent) {
    olay.preventDefault();
    suz({ q: arama.trim() });
  }

  // Veritabanı Türkçe harfleri sona atar; türleri burada alfabeye göre sıralıyoruz.
  const turler =
    kategoriler.tur === 'basarili'
      ? [...kategoriler.veri].sort((a, b) => a.localeCompare(b, 'tr'))
      : [];

  function temizle() {
    setArama('');
    setParametreler({});
  }

  return (
    <>
      <section className="karsilama">
        <h1>Bugün ne okumak istersin?</h1>
        <form className="arama" role="search" onSubmit={ara}>
          <input
            type="search"
            aria-label="Kitap adı ya da yazar"
            placeholder="Kitap adı ya da yazar ara"
            value={arama}
            maxLength={100}
            onChange={(e) => setArama(e.target.value)}
          />
          <button type="submit">Ara</button>
        </form>
        <ul className="adimlar">
          <li>
            <strong>Rafta varsa</strong> kütüphaneye gel, kütüphaneci sana ödünç versin.
          </li>
          <li>
            <strong>Rafta yoksa</strong> kitabın altındaki “Rezerve et” düğmesine bas, sıraya gir.
          </li>
          <li>
            <strong>Vazgeçersen</strong> aynı yerden ya da “Rezervasyon ve Ödünçlerim” sayfasından
            iptal et.
          </li>
        </ul>
      </section>

      <div className="turler" role="group" aria-label="Kitap türü">
        {['', ...turler].map((k) => (
          <button key={k} aria-pressed={k === kategori} onClick={() => suz({ kategori: k })}>
            {k || 'Tümü'}
          </button>
        ))}
      </div>

      {q && (
        <p>
          “{q}” için sonuçlar <button onClick={temizle}>Aramayı temizle</button>
        </p>
      )}

      {durum.tur === 'yukleniyor' && <Yukleniyor />}
      {durum.tur === 'hata' && <HataMesaji mesaj={durum.mesaj} />}
      {durum.tur === 'basarili' && (
        <>
          {durum.veri.kitaplar.length === 0 ? (
            <p className="bos">Bu süzgeçle kitap bulunamadı.</p>
          ) : (
            <p className="soluk" role="status">
              {toplam} kitap bulundu
            </p>
          )}
          <ul className="kitaplar">
            {durum.veri.kitaplar.map((kitap) => (
              <li key={kitap.id} className="kart kitap">
                <KitapKapagi {...kitap} />
                <div className="kitap-bilgi">
                  <h2>
                    {/* Süzgeçler kitap sayfasına taşınır, "Kataloğa dön" oraya geri getirir. */}
                    <Link to={`/kitaplar/${kitap.id}`} state={{ katalog: search }}>
                      {kitap.baslik}
                    </Link>
                  </h2>
                  <p className="soluk">
                    {kitap.yazar} · {kitap.yayinYili}
                  </p>
                  <p>
                    <span className="etiket">{kitap.kategori}</span>{' '}
                    <RafEtiketi raftaSayisi={kitap.raftaSayisi} />
                  </p>
                  <RezervasyonKutusu
                    kitap={kitap}
                    rezervasyon={rezervasyonlar.kitapIcin(kitap.id)}
                    degisti={() => {
                      rezervasyonlar.yenile();
                      yenile();
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <div className="sayfalar">
            {/* Adrese elle büyük bir sayfa yazıldıysa "Önceki" son gerçek sayfaya götürür. */}
            <button
              disabled={sayfa === 1}
              onClick={() => suz({ sayfa: Math.min(sayfa - 1, sayfaSayisi) })}
            >
              Önceki
            </button>
            <span>
              Sayfa {sayfa} / {sayfaSayisi}
            </span>
            <button disabled={sayfa >= sayfaSayisi} onClick={() => suz({ sayfa: sayfa + 1 })}>
              Sonraki
            </button>
          </div>
        </>
      )}
    </>
  );
}
