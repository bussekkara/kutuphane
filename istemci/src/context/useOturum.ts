import { useContext } from 'react';
import { OturumContext } from './OturumContext';

export function useOturum() {
  const baglam = useContext(OturumContext);
  if (!baglam) {
    throw new Error('useOturum() yalnızca OturumProvider içinde kullanılabilir.');
  }
  return baglam;
}
