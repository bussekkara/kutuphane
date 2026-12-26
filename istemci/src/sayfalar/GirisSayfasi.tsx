import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { hataMetni } from '../api';
import { HataMesaji } from '../bilesenler/Durumlar';
import { useOturum } from '../context/useOturum';
import { useBaslik } from '../hooks/useBaslik';

export function GirisSayfasi() {
  useBaslik('Giriş yap');
  const { girisYap } = useOturum();
  const git = useNavigate();
  const konum = useLocation();
  const [kullaniciAdi, setKullaniciAdi] = useState('');
  const [sifre, setSifre] = useState('');
  const [hata, setHata] = useState('');

  async function gonder(olay: FormEvent) {
    olay.preventDefault();
    setHata('');
    try {
      const giren = await girisYap(kullaniciAdi.trim(), sifre);
      // Önceki sayfa başka bir role aitse (ör. üye çıktı, kütüphaneci girdi) kataloğa git.
      const { onceki = '/', rol } = konum.state ?? {};
      git(rol && rol !== giren.rol ? '/' : onceki);
    } catch (e) {
      setHata(hataMetni(e));
    }
  }

  return (
    <section className="kart dar">
      <h1>Giriş yap</h1>
      <form onSubmit={gonder}>
        <label>
          Kullanıcı adı
          <input
            required
            autoComplete="username"
            autoCapitalize="none"
            aria-describedby="ad-ipucu"
            value={kullaniciAdi}
            onChange={(e) => setKullaniciAdi(e.target.value)}
          />
          <small id="ad-ipucu">E-posta değil, kullanıcı adını yaz.</small>
        </label>
        <label>
          Şifre
          <input
            required
            type="password"
            autoComplete="current-password"
            value={sifre}
            onChange={(e) => setSifre(e.target.value)}
          />
        </label>
        <HataMesaji mesaj={hata} />
        <button type="submit">Giriş yap</button>
      </form>
      <p>
        Hesabın yok mu? <Link to="/kayit">Üye ol</Link>
      </p>
    </section>
  );
}
