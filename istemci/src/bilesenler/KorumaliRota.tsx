import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useOturum } from '../context/useOturum';
import type { Rol } from '../tipler';
import { Yukleniyor } from './Durumlar';

export function KorumaliRota({ rol, children }: { rol: Rol; children: ReactNode }) {
  const { kullanici, yukleniyor } = useOturum();
  const konum = useLocation();

  if (yukleniyor) return <Yukleniyor />;
  if (!kullanici) return <Navigate to="/giris" state={{ onceki: konum.pathname }} replace />;
  if (kullanici.rol !== rol) return <p className="bildirim hata" role="alert">Bu sayfaya erişim yetkiniz yok.</p>;
  return children;
}
