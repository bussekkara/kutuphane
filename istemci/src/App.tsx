import { Route, Routes } from 'react-router';
import { Duzen } from './bilesenler/Duzen';
import { KorumaliRota } from './bilesenler/KorumaliRota';
import { BulunamadiSayfasi } from './sayfalar/BulunamadiSayfasi';
import { GirisSayfasi } from './sayfalar/GirisSayfasi';
import { HesabimSayfasi } from './sayfalar/HesabimSayfasi';
import { KatalogSayfasi } from './sayfalar/KatalogSayfasi';
import { KayitSayfasi } from './sayfalar/KayitSayfasi';
import { KitapDetaySayfasi } from './sayfalar/KitapDetaySayfasi';
import { KutuphaneciPaneli } from './sayfalar/KutuphaneciPaneli';

export function App() {
  return (
    <Routes>
      <Route element={<Duzen />}>
        <Route path="/" element={<KatalogSayfasi />} />
        <Route path="/kitaplar/:id" element={<KitapDetaySayfasi />} />
        <Route
          path="/hesabim"
          element={
            <KorumaliRota rol="uye">
              <HesabimSayfasi />
            </KorumaliRota>
          }
        />
        <Route
          path="/kutuphaneci"
          element={
            <KorumaliRota rol="kutuphaneci">
              <KutuphaneciPaneli />
            </KorumaliRota>
          }
        />
        <Route path="/giris" element={<GirisSayfasi />} />
        <Route path="/kayit" element={<KayitSayfasi />} />
        <Route path="*" element={<BulunamadiSayfasi />} />
      </Route>
    </Routes>
  );
}
