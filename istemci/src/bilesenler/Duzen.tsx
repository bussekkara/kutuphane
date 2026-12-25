import { Link, NavLink, Outlet } from 'react-router';
import { useOturum } from '../context/useOturum';

export function Duzen() {
  const { kullanici, cikisYap } = useOturum();

  return (
    <>
      <header className="ust">
        <nav aria-label="Ana menü">
          <Link to="/" className="marka">
            <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
              <path d="M12 6C9 4 6 4 2 4v14c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2Zm0 0v14" />
            </svg>
            Kampüs Kütüphanesi
          </Link>
          <NavLink to="/" end>
            Katalog
          </NavLink>
          {kullanici?.rol === 'uye' && <NavLink to="/hesabim">Rezervasyon ve Ödünçlerim</NavLink>}
          {kullanici?.rol === 'kutuphaneci' && <NavLink to="/kutuphaneci">Yönetim Paneli</NavLink>}
          <span className="bosluk" />
          {kullanici ? (
            <>
              <span className="kimlik">
                <strong>{kullanici.kullaniciAdi}</strong>
                <small>
                  {kullanici.rol === 'uye' ? `Üye no: ${kullanici.id}` : 'Kütüphaneci'}
                </small>
              </span>
              <button onClick={cikisYap}>Çıkış</button>
            </>
          ) : (
            <>
              <NavLink to="/giris">Giriş yap</NavLink>
              <Link to="/kayit" className="dugme vurgu">
                Üye ol
              </Link>
            </>
          )}
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
      <footer>Kampüs Kütüphanesi · Ödünç süresi 14 gün · Aynı anda en çok 3 kitap</footer>
    </>
  );
}
