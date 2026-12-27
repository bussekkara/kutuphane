export type Rol = 'uye' | 'kutuphaneci';

export interface Kullanici {
  id: number;
  kullaniciAdi: string;
  eposta: string;
  rol: Rol;
}

// Kütüphanecinin üye aramasından dönen kısa bilgi.
export interface Uye {
  id: number;
  kullaniciAdi: string;
  aktifOdunc: number;
}

export interface Kitap {
  id: number;
  baslik: string;
  yazar: string;
  isbn: string;
  yayinYili: number;
  kategori: string;
  kapakUrl: string | null;
  raftaSayisi: number;
}

export interface Nusha {
  id: number;
  kitapId: number;
  barkod: string;
  durum: 'rafta' | 'oduncte' | 'kayip';
}

export interface KitapDetay extends Kitap {
  nushalar: Nusha[];
}

export interface Odunc {
  id: number;
  nushaId: number;
  kullaniciId: number;
  kullaniciAdi: string;
  kitapBaslik: string;
  barkod: string;
  alisTarihi: string;
  sonIadeTarihi: string;
  iadeTarihi: string | null;
  durum: 'aktif' | 'iade_edildi';
  uzatildi: boolean;
}

export interface Rezervasyon {
  id: number;
  kitapId: number;
  kitapBaslik: string;
  yazar: string;
  kategori: string;
  kapakUrl: string | null;
  kullaniciAdi: string;
  olusturmaZamani: string;
  durum: 'bekliyor' | 'hazir' | 'iptal' | 'tamamlandi';
}
