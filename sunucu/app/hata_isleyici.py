from fastapi import Request
from fastapi.responses import JSONResponse

from app.gunluk import logger


async def genel_500_isleyici(request: Request, exc: Exception) -> JSONResponse:
    """Ayrıntı yalnız sunucu günlüğüne; istemciye sabit mesaj (bilgi sızmasın)."""
    logger.error("beklenmeyen hata: %s %s", request.method, request.url.path, exc_info=exc)
    return JSONResponse(status_code=500, content={"detail": "Beklenmeyen bir hata oluştu"})
