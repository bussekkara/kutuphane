"""Tek satırlık JSON günlük. Şifre, token ve kişisel veri ASLA yazılmaz."""

import json
import logging


class JSONFormatter(logging.Formatter):
    def format(self, kayit: logging.LogRecord) -> str:
        satir = {
            "zaman": self.formatTime(kayit, "%Y-%m-%dT%H:%M:%S"),
            "seviye": kayit.levelname,
            "mesaj": kayit.getMessage(),
        }
        if kayit.exc_info:
            satir["iz"] = self.formatException(kayit.exc_info)
        return json.dumps(satir, ensure_ascii=False)


logger = logging.getLogger("kutuphane")
_cikis = logging.StreamHandler()
_cikis.setFormatter(JSONFormatter())
logger.addHandler(_cikis)
logger.setLevel(logging.INFO)
