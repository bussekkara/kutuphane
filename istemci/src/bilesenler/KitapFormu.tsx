import { useState, type FormEvent } from 'react';
import { hataMetni } from '../api';
import { HataMesaji } from './Durumlar';

export interface KitapAlanlari {
  baslik: string;
  yazar: string;
  isbn: string;
  yayinYili: string;
  kategori: string;
  kapakUrl: string;
  barkod: string;
}

export const BOS_KITAP: KitapAlanlari = {
  baslik: '', yazar: '', isbn: '', yayinYili: '', kategori: '', kapakUrl: '', barkod: '',
};

const ETIKETLER: [keyof KitapAlanlari, string][] = [
  ['baslik', 'Başlık'],
  ['yazar', 'Yazar'],
  ['isbn', 'ISBN'],
  ['yayinYili', 'Yayın yılı'],
  ['kategori', 'Kategori'],
  ['kapakUrl', 'Kapak resmi adresi (isteğe bağlı, https://...)'],
  ['barkod', 'İlk nüshanın barkodu'],
];

interface KitapFormuProps {
  ilk?: KitapAlanlari;
  barkodIste?: boolean;
  dugme: string;
  kaydet: (alanlar: KitapAlanlari) => Promise<void>;
}

export function KitapFormu({ ilk = BOS_KITAP, barkodIste = false, dugme, kaydet }: KitapFormuProps) {
  const [alanlar, setAlanlar] = useState(ilk);
  const [hata, setHata] = useState('');

  async function gonder(olay: FormEvent) {
    olay.preventDefault();
    setHata('');
    try {
      await kaydet(alanlar);
      if (barkodIste) setAlanlar(ilk); // yalnız ekleme formu temizlenir
    } catch (e) {
      setHata(hataMetni(e));
    }
  }

  return (
    <form onSubmit={gonder}>
      {ETIKETLER.filter(([ad]) => barkodIste || ad !== 'barkod').map(([ad, etiket]) => (
        <label key={ad}>
          {etiket}
          <input
            type={ad === 'yayinYili' ? 'number' : 'text'}
            required={ad !== 'kapakUrl'}
            pattern={ad === 'kapakUrl' ? '(https://|/kapaklar/).+' : undefined}
            title={ad === 'kapakUrl' ? 'https:// ile başlayan resim adresi' : undefined}
            value={alanlar[ad]}
            onChange={(e) => setAlanlar({ ...alanlar, [ad]: e.target.value })}
          />
        </label>
      ))}
      <HataMesaji mesaj={hata} />
      <button type="submit">{dugme}</button>
    </form>
  );
}
