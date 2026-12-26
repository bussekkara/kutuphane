import { useState, type ReactNode } from 'react';
import { useGecikmeli } from '../hooks/useGecikmeli';
import { useVeri } from '../hooks/useVeri';
import { HataMesaji } from './Durumlar';

interface AramaSeciciProps<T> {
  etiket: string;
  ara: (q: string, signal: AbortSignal) => Promise<T[]>;
  satir: (kayit: T) => ReactNode;
  secilemez: (kayit: T) => boolean;
  sec: (kayit: T) => void;
}

// Yazdıkça arayan ve sonuçlardan birini seçtiren kutu (kitap ve üye için ortak).
export function AramaSecici<T extends { id: number }>({
  etiket, ara, satir, secilemez, sec,
}: AramaSeciciProps<T>) {
  const [metin, setMetin] = useState('');
  const q = useGecikmeli(metin.trim());
  const { durum } = useVeri<T[]>((signal) => (q ? ara(q, signal) : Promise.resolve([])), [q]);

  return (
    <div>
      <label>
        {etiket}
        <input
          type="search"
          maxLength={100}
          value={metin}
          onChange={(e) => setMetin(e.target.value)}
          // Aramada Enter'a basmak ödünç formunu göndermesin.
          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
        />
      </label>
      {durum.tur === 'hata' && <HataMesaji mesaj={durum.mesaj} />}
      {q && durum.tur === 'basarili' && (
        <ul className="sonuclar" aria-label={`${etiket} sonuçları`}>
          {durum.veri.map((kayit) => (
            <li key={kayit.id}>
              <button type="button" disabled={secilemez(kayit)} onClick={() => sec(kayit)}>
                {satir(kayit)}
              </button>
            </li>
          ))}
          {durum.veri.length === 0 && <li className="soluk">Sonuç bulunamadı.</li>}
        </ul>
      )}
    </div>
  );
}
