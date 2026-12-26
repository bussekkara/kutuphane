import { useEffect } from 'react';

// Tarayıcı sekmesinin başlığı: "Giriş yap · Kampüs Kütüphanesi".
export function useBaslik(sayfa: string) {
  useEffect(() => {
    document.title = `${sayfa} · Kampüs Kütüphanesi`;
  }, [sayfa]);
}
