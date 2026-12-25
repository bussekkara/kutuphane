const TABAN_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

// 401 gelince oturumu kapatmak için OturumProvider bu olayı dinler.
export const OTURUM_BITTI = 'oturum-bitti';

export class ApiHatasi extends Error {
  status: number;
  detail: unknown;

  constructor(status: number, detail: unknown) {
    super(typeof detail === 'string' ? detail : `İstek başarısız (${status})`);
    this.status = status;
    this.detail = detail;
  }
}

async function cevabiIsle<T>(cevap: Response): Promise<T> {
  if (!cevap.ok) {
    const govde = await cevap.json().catch(() => null);
    throw new ApiHatasi(cevap.status, govde?.detail);
  }
  return (cevap.status === 204 ? undefined : await cevap.json()) as T;
}

export async function istekGonder<T>(
  yol: string,
  secenekler: {
    metot?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    govde?: unknown;
    token?: string | null;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  const { metot = 'GET', govde, token, signal } = secenekler;
  const basliklar: Record<string, string> = {};
  if (token) basliklar.Authorization = `Bearer ${token}`;

  // Giriş isteği form-encoded gider (OAuth2), diğerleri JSON.
  const form = govde instanceof URLSearchParams;
  if (govde !== undefined && !form) basliklar['Content-Type'] = 'application/json';

  const cevap = await fetch(`${TABAN_URL}${yol}`, {
    method: metot,
    headers: basliklar,
    body: form ? govde : govde === undefined ? undefined : JSON.stringify(govde),
    signal,
  });
  if (cevap.status === 401 && token) window.dispatchEvent(new Event(OTURUM_BITTI));
  return cevabiIsle<T>(cevap);
}

export function hataMetni(hata: unknown): string {
  return hata instanceof Error ? hata.message : 'Bilinmeyen bir hata oluştu.';
}
