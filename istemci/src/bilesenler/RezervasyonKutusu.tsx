import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { hataMetni, istekGonder } from '../api';
import { useOturum } from '../context/useOturum';
import type { Kitap, Rezervasyon } from '../tipler';
import { HataMesaji } from './Durumlar';

interface RezervasyonKutusuProps {
  kitap: Kitap;
  rezervasyon?: Rezervasyon; // üyenin bu kitap için süren rezervasyonu
  degisti: () => void; // işlemden sonra listeleri tazelemek için
}

// Rezerve etme ve iptal, hem katalogda hem kitap sayfasında bu kutudan yapılır.
export function RezervasyonKutusu({ kitap, rezervasyon, degisti }: RezervasyonKutusuProps) {
  const { kullanici, token } = useOturum();
  const konum = useLocation();
  const [hata, setHata] = useState('');
  const [bekliyor, setBekliyor] = useState(false);

  async function gonder(istek: () => Promise<unknown>) {
    setHata('');
    setBekliyor(true);
    try {
      await istek();
    } catch (e) {
      setHata(hataMetni(e));
    } finally {
      setBekliyor(false);
      degisti();
    }
  }

  function rezerveEt() {
    void gonder(() =>
      istekGonder('/rezervasyonlar', { metot: 'POST', token, govde: { kitapId: kitap.id } }),
    );
  }

  function iptalEt() {
    if (!rezervasyon || !window.confirm(`"${kitap.baslik}" rezervasyonu iptal edilsin mi?`)) return;
    void gonder(() => istekGonder(`/rezervasyonlar/${rezervasyon.id}`, { metot: 'DELETE', token }));
  }

  if (kullanici?.rol === 'kutuphaneci') return null;

  let icerik;
  if (rezervasyon) {
    icerik = (
      <>
        <p className={`rez-not ${rezervasyon.durum}`}>
          {rezervasyon.durum === 'hazir'
            ? '✓ Kitap hazır, kütüphaneden alabilirsin.'
            : '✓ Rezerve ettin, sıradasın.'}
        </p>
        <button className="tehlike" disabled={bekliyor} onClick={iptalEt}>
          Rezervasyonu iptal et
        </button>
      </>
    );
  } else if (kitap.raftaSayisi > 0) {
    icerik = <p className="rez-not">Rezervasyon gerekmez, kütüphaneden hemen alabilirsin.</p>;
  } else if (!kullanici) {
    icerik = (
      <Link className="dugme" to="/giris" state={{ onceki: konum.pathname + konum.search }}>
        Rezerve etmek için giriş yap
      </Link>
    );
  } else {
    icerik = (
      <button className="vurgu" disabled={bekliyor} onClick={rezerveEt}>
        Rezerve et
      </button>
    );
  }

  return (
    <div className="rezervasyon">
      {icerik}
      <HataMesaji mesaj={hata} />
    </div>
  );
}
