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
