import { createContext, useEffect, useState, type ReactNode } from 'react';
import { istekGonder, OTURUM_BITTI } from '../api';
import type { Kullanici } from '../tipler';

export interface OturumBaglami {
  kullanici: Kullanici | null;
  token: string | null;
  yukleniyor: boolean;
  girisYap: (kullaniciAdi: string, sifre: string) => Promise<Kullanici>;
  kayitOl: (kullaniciAdi: string, eposta: string, sifre: string) => Promise<void>;
  cikisYap: () => void;
}

export const OturumContext = createContext<OturumBaglami | null>(null);

const ANAHTAR = 'kutuphane-token';

export function OturumProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState(() => localStorage.getItem(ANAHTAR));
  const [kullanici, setKullanici] = useState<Kullanici | null>(null);
  const [yukleniyor, setYukleniyor] = useState(token !== null);

  function cikisYap() {
    localStorage.removeItem(ANAHTAR);
    setToken(null);
    setKullanici(null);
    setYukleniyor(false);
  }

  useEffect(() => {
    window.addEventListener(OTURUM_BITTI, cikisYap);
    return () => window.removeEventListener(OTURUM_BITTI, cikisYap);
  }, []);

  // Sayfa yenilendiğinde token'dan kullanıcıyı geri yükle.
  useEffect(() => {
    if (!token || kullanici) return;
    istekGonder<Kullanici>('/auth/ben', { token })
      .then(setKullanici)
      .catch(cikisYap)
      .finally(() => setYukleniyor(false));
  }, [token, kullanici]);

  async function girisYap(kullaniciAdi: string, sifre: string) {
    const cevap = await istekGonder<{ access_token: string }>('/auth/token', {
      metot: 'POST',
      govde: new URLSearchParams({ username: kullaniciAdi, password: sifre }),
    });
    const ben = await istekGonder<Kullanici>('/auth/ben', { token: cevap.access_token });
    localStorage.setItem(ANAHTAR, cevap.access_token);
    setKullanici(ben);
    setToken(cevap.access_token);
    return ben;
  }

  async function kayitOl(kullaniciAdi: string, eposta: string, sifre: string) {
    await istekGonder('/auth/kayit', {
      metot: 'POST',
      govde: { kullaniciAdi, eposta, sifre },
    });
    await girisYap(kullaniciAdi, sifre);
  }

  return (
    <OturumContext.Provider
      value={{ kullanici, token, yukleniyor, girisYap, kayitOl, cikisYap }}
    >
      {children}
    </OturumContext.Provider>
  );
}
