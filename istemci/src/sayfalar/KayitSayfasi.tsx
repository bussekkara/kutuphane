import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { hataMetni } from '../api';
import { HataMesaji } from '../bilesenler/Durumlar';
import { useOturum } from '../context/useOturum';
import { useBaslik } from '../hooks/useBaslik';
import { epostaHatasi } from '../yardimcilar';

export function KayitSayfasi() {
  useBaslik('Üye ol');
  const { kayitOl } = useOturum();
  const git = useNavigate();
  const [kullaniciAdi, setKullaniciAdi] = useState('');
  const [eposta, setEposta] = useState('');
  const [sifre, setSifre] = useState('');
  const [hata, setHata] = useState('');

  async function gonder(olay: FormEvent) {
    olay.preventDefault();
    const sorun = epostaHatasi(eposta.trim());
    setHata(sorun);
    if (sorun) return;
    try {
      await kayitOl(kullaniciAdi.trim(), eposta.trim(), sifre);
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
          {/* type="email" değil: tarayıcının uyarısı neyin yanlış olduğunu açıkça söylemiyor. */}
          <input
            required
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            aria-describedby="eposta-ipucu"
            value={eposta}
            onChange={(e) => setEposta(e.target.value)}
          />
          <small id="eposta-ipucu">Örnek: ad@gmail.com (Türkçe harf ve boşluk olmadan)</small>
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
