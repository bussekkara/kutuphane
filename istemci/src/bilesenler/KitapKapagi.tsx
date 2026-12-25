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
}

// Süs amaçlıdır; aynı bilgiler yanında metin olarak da yazar.
export function KitapKapagi({ baslik, yazar, kategori }: KitapKapagiProps) {
  return (
    <div className={`kapak ${RENKLER[kategori] ?? 'lacivert'}`} aria-hidden="true">
      <span className="kapak-baslik">{baslik}</span>
      <span className="kapak-yazar">{yazar}</span>
    </div>
  );
}
