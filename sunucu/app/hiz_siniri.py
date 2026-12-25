"""Giriş uç noktası için sabit pencere hız sınırı (bellekte)."""

from time import monotonic

from fastapi import HTTPException, Request

PENCERE_SANIYE = 60
MAX_DENEME = 5
# istemci adresi -> (deneme sayısı, pencerenin başlangıcı)
hiz_siniri_deposu: dict[str, tuple[int, float]] = {}


def hiz_sinirlayici(request: Request) -> None:
    adres = request.client.host if request.client else "bilinmiyor"
    simdi = monotonic()
    sayac, baslangic = hiz_siniri_deposu.get(adres, (0, simdi))
    if simdi - baslangic >= PENCERE_SANIYE:
        sayac, baslangic = 0, simdi
    sayac += 1
    hiz_siniri_deposu[adres] = (sayac, baslangic)
    if sayac > MAX_DENEME:
        kalan = PENCERE_SANIYE - (simdi - baslangic)
        raise HTTPException(
            status_code=429,
            detail="Çok fazla deneme yapıldı, lütfen daha sonra tekrar deneyin",
            headers={"Retry-After": str(max(int(kalan), 1))},
        )
