import { istekGonder } from '../api';
import { useOturum } from '../context/useOturum';
import type { Rezervasyon } from '../tipler';
import { useVeri } from './useVeri';

// Üyenin rezervasyonları. Ziyaretçi ve kütüphaneci için istek atılmaz, liste boştur.
export function useRezervasyonlarim() {
  const { kullanici, token } = useOturum();
  const uyeMi = kullanici?.rol === 'uye';
  const { durum, yenile } = useVeri<Rezervasyon[]>(
    (signal) =>
      uyeMi ? istekGonder('/rezervasyonlar/benim', { token, signal }) : Promise.resolve([]),
    [token, uyeMi],
  );

  // Bir kitap için süren (sırada ya da hazır) rezervasyonu bulur.
  function kitapIcin(kitapId: number) {
    if (durum.tur !== 'basarili') return undefined;
    return durum.veri.find(
      (r) => r.kitapId === kitapId && (r.durum === 'bekliyor' || r.durum === 'hazir'),
    );
  }

  return { durum, yenile, kitapIcin };
}
