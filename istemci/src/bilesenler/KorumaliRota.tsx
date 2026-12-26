import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useOturum } from '../context/useOturum';
import { useBaslik } from '../hooks/useBaslik';
import type { Rol } from '../tipler';
import { HataMesaji, Yukleniyor } from './Durumlar';

function YetkiYok() {
  useBaslik('Yetkiniz yok');
  return <HataMesaji mesaj="Bu sayfaya erişim yetkiniz yok." />;
}

export function KorumaliRota({ rol, children }: { rol: Rol; children: ReactNode }) {
  const { kullanici, yukleniyor } = useOturum();
  const konum = useLocation();

  if (yukleniyor) return <Yukleniyor />;
  if (!kullanici) return <Navigate to="/giris" state={{ onceki: konum.pathname, rol }} replace />;
  if (kullanici.rol !== rol) return <YetkiYok />;
  return children;
}
