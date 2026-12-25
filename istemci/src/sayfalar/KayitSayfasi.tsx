import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { hataMetni } from '../api';
import { HataMesaji } from '../bilesenler/Durumlar';
import { useOturum } from '../context/useOturum';

export function KayitSayfasi() {
  const { kayitOl } = useOturum();
  const git = useNavigate();
  const [kullaniciAdi, setKullaniciAdi] = useState('');
  const [eposta, setEposta] = useState('');
  const [sifre, setSifre] = useState('');
  const [hata, setHata] = useState('');

  async function gonder(olay: FormEvent) {
    olay.preventDefault();
    setHata('');
    try {
      await kayitOl(kullaniciAdi.trim(), eposta, sifre);
      git('/');
    } catch (e) {
      setHata(hataMetni(e));
    }
  }

  return (
    <section className="kart dar">
      <h1>Üye ol</h1>
      <form onSubmit={gonder}>
        <label>
          Kullanıcı adı
          <input required value={kullaniciAdi} onChange={(e) => setKullaniciAdi(e.target.value)} />
        </label>
        <label>
          E-posta
          <input required type="email" value={eposta} onChange={(e) => setEposta(e.target.value)} />
        </label>
        <label>
          Şifre (en az 8 karakter)
          <input
            required
            type="password"
            minLength={8}
            value={sifre}
            onChange={(e) => setSifre(e.target.value)}
          />
        </label>
        <HataMesaji mesaj={hata} />
        <button type="submit">Üye ol</button>
      </form>
      <p>
        Zaten üye misin? <Link to="/giris">Giriş yap</Link>
      </p>
    </section>
  );
}
