const ASAMALAR = ['Rezerve edildi', 'Sırada', 'Hazır'];

// Rezervasyonun hangi adımda olduğunu gösteren çizgi; geçilen adımlarda ✓ görünür.
export function RezervasyonAsamalari({ hazir }: { hazir: boolean }) {
  const simdiki = hazir ? 2 : 1;
  return (
    <ol className="asamalar" aria-label="Rezervasyon aşamaları">
      {ASAMALAR.map((ad, i) => (
        <li
          key={ad}
          className={i < simdiki || hazir ? 'gecildi' : ''}
          aria-current={i === simdiki ? 'step' : undefined}
        >
          {ad}
        </li>
      ))}
    </ol>
  );
}
