import { useEffect, useState } from 'react';
import { hataMetni } from '../api';

export type VeriDurumu<T> =
  | { tur: 'yukleniyor' }
  | { tur: 'hata'; mesaj: string }
  | { tur: 'basarili'; veri: T };

export function useVeri<T>(
  cagri: (signal: AbortSignal) => Promise<T>,
  bagimliliklar: unknown[],
) {
  const [durum, setDurum] = useState<VeriDurumu<T>>({ tur: 'yukleniyor' });
  const [surum, setSurum] = useState(0);

  // Bağımlılık değişince eski veri ekranda kalmasın. yenile() buraya girmez,
  // böylece işlem sonrası sayfa yanıp sönmez.
  useEffect(() => setDurum({ tur: 'yukleniyor' }), bagimliliklar);

  useEffect(() => {
    const controller = new AbortController();

    cagri(controller.signal)
      .then((veri) => setDurum({ tur: 'basarili', veri }))
      .catch((hata: unknown) => {
        // İptal edilen istek ekranda hata göstermemeli.
        if (hata instanceof DOMException && hata.name === 'AbortError') return;
        setDurum({ tur: 'hata', mesaj: hataMetni(hata) });
      });

    return () => controller.abort();
  }, [...bagimliliklar, surum]);

  // Bir işlemden sonra listeyi tazelemek için.
  const yenile = () => setSurum((s) => s + 1);
  return { durum, yenile };
}
