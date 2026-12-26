import { Link } from 'react-router';
import { useBaslik } from '../hooks/useBaslik';

export function BulunamadiSayfasi() {
  useBaslik('Sayfa bulunamadı');
  return (
    <>
      <h1>Sayfa bulunamadı</h1>
      <p>
        <Link to="/">Kataloğa dön</Link>
      </p>
    </>
  );
}
