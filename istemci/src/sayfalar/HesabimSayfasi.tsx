import { useState } from 'react';
import { Link } from 'react-router';
import { hataMetni, istekGonder } from '../api';
import { BilgiMesaji, HataMesaji, Yukleniyor } from '../bilesenler/Durumlar';
import { KitapKapagi } from '../bilesenler/KitapKapagi';
import { RezervasyonAsamalari } from '../bilesenler/RezervasyonAsamalari';
import { useOturum } from '../context/useOturum';
import { useBaslik } from '../hooks/useBaslik';
import { useRezervasyonlarim } from '../hooks/useRezervasyonlarim';
import { useVeri } from '../hooks/useVeri';
import type { Odunc } from '../tipler';
import { gecikmisMi, kalanGun, tarihYaz } from '../yardimcilar';

const ODUNC_LIMITI = 3;

const REZERVASYON_DURUMU = {
  bekliyor: 'sırada',
  hazir: 'hazır',
  iptal: 'iptal edildi',
  tamamlandi: 'teslim alındı',
};

export function HesabimSayfasi() {
  useBaslik('Rezervasyon ve ödünçlerim');
  const { token } = useOturum();
  const [hata, setHata] = useState('');
  const [bilgi, setBilgi] = useState('');
  const oduncler = useVeri<Odunc[]>(
    (signal) => istekGonder('/oduncler/benim', { token, signal }),
    [token],
  );
  const rezervasyonlar = useRezervasyonlarim();

  async function calistir(yol: string, metot: 'POST' | 'DELETE', mesaj: string) {
    setHata('');
    setBilgi('');
    try {
      await istekGonder(yol, { metot, token });
      setBilgi(mesaj);
      oduncler.yenile();
      rezervasyonlar.yenile();
    } catch (e) {
      setHata(hataMetni(e));
    }
  }

  function iptalEt(id: number, baslik: string) {
    if (!window.confirm(`"${baslik}" rezervasyonu iptal edilsin mi?`)) return;
    void calistir(`/rezervasyonlar/${id}`, 'DELETE', 'Rezervasyon iptal edildi.');
  }

  const o = oduncler.durum;
  const r = rezervasyonlar.durum;
  if (o.tur === 'yukleniyor' || r.tur === 'yukleniyor') return <Yukleniyor />;
  if (o.tur === 'hata') return <HataMesaji mesaj={o.mesaj} />;
  if (r.tur === 'hata') return <HataMesaji mesaj={r.mesaj} />;

  const elimdekiler = o.veri.filter((odunc) => odunc.durum === 'aktif');
  const iadeler = o.veri.filter((odunc) => odunc.durum === 'iade_edildi');
  const surenler = r.veri.filter((rez) => rez.durum === 'bekliyor' || rez.durum === 'hazir');
  const kapananlar = r.veri.filter((rez) => rez.durum === 'iptal' || rez.durum === 'tamamlandi');

  return (
    <>
      <h1>Rezervasyon ve ödünçlerim</h1>
      <HataMesaji mesaj={hata} />
      <BilgiMesaji mesaj={bilgi} />

      <h2>Rezervasyonlarım ({surenler.length})</h2>
      {surenler.length === 0 && (
        <p className="bos">
          Süren rezervasyonun yok. <Link to="/">Katalogda</Link> rafta kalmayan bir kitabın altındaki
          “Rezerve et” düğmesine basabilirsin.
        </p>
      )}
      <ul className="liste">
        {surenler.map((rez) => (
          <li key={rez.id} className={`kart rez-kart ${rez.durum}`}>
            <KitapKapagi {...rez} baslik={rez.kitapBaslik} />
            <div>
              <h3>
                <Link to={`/kitaplar/${rez.kitapId}`}>{rez.kitapBaslik}</Link>
              </h3>
              <p className="soluk">
                {rez.yazar} · {tarihYaz(rez.olusturmaZamani)} tarihinde rezerve ettin
              </p>
              <RezervasyonAsamalari hazir={rez.durum === 'hazir'} />
              <p className="rez-mesaj">
                {rez.durum === 'hazir'
                  ? 'Kitabın hazır! Kütüphaneye gelip teslim alabilirsin.'
                  : 'Kitap iade edilip sıra sana gelince burada “Hazır” yazacak.'}
              </p>
            </div>
            <button className="tehlike" onClick={() => iptalEt(rez.id, rez.kitapBaslik)}>
              Rezervasyonu iptal et
            </button>
          </li>
        ))}
      </ul>

      <h2>
        Elimdeki kitaplar ({elimdekiler.length}/{ODUNC_LIMITI})
      </h2>
      {elimdekiler.length === 0 && <p className="bos">Şu an elinde kütüphane kitabı yok.</p>}
      <ul className="liste">
        {elimdekiler.map((odunc) => {
          const gecikmis = gecikmisMi(odunc);
          const gun = kalanGun(odunc.sonIadeTarihi);
          return (
            <li key={odunc.id} className={gecikmis ? 'kart gecikmis' : 'kart'}>
              <div>
                <h3>{odunc.kitapBaslik}</h3>
                <p className="soluk">
                  {odunc.barkod} · Son iade: {tarihYaz(odunc.sonIadeTarihi)}
                </p>
              </div>
              {gecikmis ? (
                <span className="etiket kirmizi">GECİKMİŞ, hemen iade et</span>
              ) : (
                <span className={`etiket ${gun <= 3 ? 'turuncu' : 'yesil'}`}>{gun} gün kaldı</span>
              )}
              {!gecikmis && !odunc.uzatildi && (
                <button
                  onClick={() =>
                    calistir(`/oduncler/${odunc.id}/uzat`, 'POST', 'Süre 7 gün uzatıldı.')
                  }
                >
                  7 gün uzat
                </button>
              )}
              {odunc.uzatildi && <span className="soluk">Süre uzatıldı</span>}
            </li>
          );
        })}
      </ul>

      <details>
        <summary>Geçmiş ({iadeler.length + kapananlar.length})</summary>
        <ul>
          {iadeler.map((odunc) => (
            <li key={`o${odunc.id}`}>
              {odunc.kitapBaslik}: {odunc.iadeTarihi && tarihYaz(odunc.iadeTarihi)} tarihinde iade
              edildi
            </li>
          ))}
          {kapananlar.map((rez) => (
            <li key={`r${rez.id}`}>
              {rez.kitapBaslik}: rezervasyon, {REZERVASYON_DURUMU[rez.durum]}
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}
