import { useState, type FormEvent } from 'react';
import { hataMetni, istekGonder } from '../api';
import { useOturum } from '../context/useOturum';
import type { Kitap, KitapDetay, Uye } from '../tipler';
import { ODUNC_LIMITI } from '../yardimcilar';
import { AramaSecici } from './AramaSecici';
import { HataMesaji } from './Durumlar';

interface OduncVerFormuProps {
  ilkBarkod: string;
  // Ödünç verilebildiyse true döner; form ancak o zaman temizlenir.
  oduncVer: (barkod: string, uyeId: number) => Promise<boolean>;
}

export function OduncVerFormu({ ilkBarkod, oduncVer }: OduncVerFormuProps) {
  const { token } = useOturum();
  const [barkod, setBarkod] = useState(ilkBarkod);
  const [kitap, setKitap] = useState<KitapDetay | null>(null);
  const [uye, setUye] = useState<Uye | null>(null);
  const [hata, setHata] = useState('');
  const raftakiler = kitap?.nushalar.filter((n) => n.durum === 'rafta') ?? [];

  async function kitapSec({ id }: Kitap) {
    setHata('');
    try {
      const detay = await istekGonder<KitapDetay>(`/kitaplar/${id}`);
      setKitap(detay);
      setBarkod(detay.nushalar.find((n) => n.durum === 'rafta')?.barkod ?? '');
    } catch (e) {
      setHata(hataMetni(e));
    }
  }

  function kitabiBirak() {
    setKitap(null);
    setBarkod('');
  }

  async function gonder(olay: FormEvent) {
    olay.preventDefault();
    setHata('');
    if (!uye) {
      setHata('Önce üyeyi arayıp listeden seçin.');
      return;
    }
    if (await oduncVer(barkod.trim(), uye.id)) {
      kitabiBirak();
      setUye(null);
    }
  }

  return (
    <form className="odunc-formu" onSubmit={gonder}>
      <fieldset>
        <legend>1. Kitap</legend>
        {kitap ? (
          <>
            <p className="secilen">
              <strong>{kitap.baslik}</strong>
              <button type="button" aria-label="Kitabı değiştir" onClick={kitabiBirak}>
                Değiştir
              </button>
            </p>
            <label>
              Raftaki nüsha
              <select required value={barkod} onChange={(e) => setBarkod(e.target.value)}>
                {raftakiler.map((n) => (
                  <option key={n.id}>{n.barkod}</option>
                ))}
              </select>
            </label>
          </>
        ) : (
          <>
            <AramaSecici<Kitap>
              etiket="Kitap adı ya da yazar"
              ara={(q, signal) =>
                istekGonder(`/kitaplar?boyut=5&q=${encodeURIComponent(q)}`, { signal })
              }
              satir={(k) => (
                <>
                  {k.baslik} <small>{k.raftaSayisi > 0 ? `Rafta ${k.raftaSayisi}` : 'Rafta yok'}</small>
                </>
              )}
              secilemez={(k) => k.raftaSayisi === 0}
              sec={kitapSec}
            />
            <label>
              ya da barkod
              <input required value={barkod} onChange={(e) => setBarkod(e.target.value)} />
            </label>
          </>
        )}
      </fieldset>

      <fieldset>
        <legend>2. Üye</legend>
        {uye ? (
          <p className="secilen">
            <strong>{uye.kullaniciAdi}</strong> {uye.aktifOdunc}/{ODUNC_LIMITI} kitap
            <button type="button" aria-label="Üyeyi değiştir" onClick={() => setUye(null)}>
              Değiştir
            </button>
          </p>
        ) : (
          <AramaSecici<Uye>
            etiket="Üyenin kullanıcı adı"
            ara={(q, signal) =>
              istekGonder(`/uyeler?q=${encodeURIComponent(q)}`, { token, signal })
            }
            satir={(u) => (
              <>
                {u.kullaniciAdi}{' '}
                <small>
                  {u.aktifOdunc}/{ODUNC_LIMITI} kitap{u.aktifOdunc >= ODUNC_LIMITI && ', limit dolu'}
                </small>
              </>
            )}
            secilemez={(u) => u.aktifOdunc >= ODUNC_LIMITI}
            sec={setUye}
          />
        )}
      </fieldset>

      <HataMesaji mesaj={hata} />
      <button type="submit">Ödünç ver</button>
    </form>
  );
}
