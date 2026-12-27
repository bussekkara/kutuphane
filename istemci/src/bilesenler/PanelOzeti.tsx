interface OzetKutusu {
  ad: string;
  sayi: number | null; // null: veri henüz gelmedi
  sekme: string;
  renk: string;
  cizim: string; // simgenin SVG yolu
}

interface PanelOzetiProps {
  kutular: OzetKutusu[];
  sec: (sekme: string) => void;
}

// Panelin üstündeki sayılar; tıklanınca ilgili sekme açılır.
export function PanelOzeti({ kutular, sec }: PanelOzetiProps) {
  return (
    <ul className="ozet">
      {kutular.map((k) => (
        <li key={k.ad}>
          <button className={k.renk} onClick={() => sec(k.sekme)}>
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path d={k.cizim} />
            </svg>
            <span>
              <strong>{k.sayi ?? '–'}</strong> {k.ad}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
