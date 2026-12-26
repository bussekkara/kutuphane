import { useEffect, useState } from 'react';

// Değeri, yazma durduktan `ms` sonra verir; her tuşta istek gitmesin diye.
export function useGecikmeli(deger: string, ms = 300) {
  const [sonuc, setSonuc] = useState(deger);
  useEffect(() => {
    const zamanlayici = setTimeout(() => setSonuc(deger), ms);
    return () => clearTimeout(zamanlayici);
  }, [deger, ms]);
  return sonuc;
}
