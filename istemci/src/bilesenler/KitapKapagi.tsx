import { useState } from 'react';

// Her türün kendi kapak rengi vardır (renkler index.css içinde).
const RENKLER: Record<string, string> = {
  Roman: 'bordo',
  Yazılım: 'lacivert',
  Tarih: 'kahve',
  Bilim: 'petrol',
  Felsefe: 'mor',
  Psikoloji: 'gul',
  Ekonomi: 'yesil',
  Matematik: 'celik',
  Şiir: 'kiremit',
};

interface KitapKapagiProps {
  baslik: string;
  yazar: string;
  kategori: string;
  kapakUrl: string | null;
}

// Süs amaçlıdır; aynı bilgiler yanında metin olarak da yazar.
// Resim yoksa ya da açılmazsa türün renginde yazılı kapak görünür.
export function KitapKapagi({ baslik, yazar, kategori, kapakUrl }: KitapKapagiProps) {
  const [acilmayan, setAcilmayan] = useState<string | null>(null);

  return (
    <div className={`kapak ${RENKLER[kategori] ?? 'lacivert'}`} aria-hidden="true">
      <span className="kapak-baslik">{baslik}</span>
      <span className="kapak-yazar">{yazar}</span>
      {kapakUrl && kapakUrl !== acilmayan && (
        <img src={kapakUrl} alt="" loading="lazy" onError={() => setAcilmayan(kapakUrl)} />
      )}
    </div>
  );
}
