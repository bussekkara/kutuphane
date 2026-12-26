// Sunucudaki ODUNC_LIMITI ile aynı; asıl denetim sunucudadır.
export const ODUNC_LIMITI = 3;

const GUN_MS = 24 * 60 * 60 * 1000;

export function tarihYaz(iso: string) {
  return new Date(iso).toLocaleDateString('tr-TR');
}

// Son iade tarihine kalan gün; gecikmişse negatif.
export function kalanGun(sonIade: string) {
  return Math.ceil((new Date(sonIade).getTime() - Date.now()) / GUN_MS);
}

export function gecikmisMi(odunc: { durum: string; sonIadeTarihi: string }) {
  return odunc.durum === 'aktif' && new Date(odunc.sonIadeTarihi) < new Date();
}

// E-postadaki sorunu açıkça söyler; sorun yoksa boş metin döner. Sunucu da ayrıca denetler.
export function epostaHatasi(eposta: string): string {
  if (/\s/.test(eposta)) return 'E-postada boşluk olamaz.';
  const turkce = eposta.match(/[çğıöşüÇĞİÖŞÜ]/);
  if (turkce) return `E-postada Türkçe harf olamaz: “${turkce[0]}”`;
  if (!eposta.includes('@')) return 'E-postada @ işareti eksik. Örnek: ad@gmail.com';
  if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(eposta)) {
    return 'E-posta eksik ya da hatalı. Örnek: ad@gmail.com';
  }
  return '';
}
