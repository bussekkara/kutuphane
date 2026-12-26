from fastapi import APIRouter, Depends, Query

from app.bagimliliklar import get_current_kutuphaneci
from app.depo import Depo, get_depo
from app.modeller import Uye

router = APIRouter(prefix="/uyeler", tags=["uyeler"])


@router.get("", response_model=list[Uye], dependencies=[Depends(get_current_kutuphaneci)])
def uye_ara(q: str = Query(min_length=1, max_length=100), depo: Depo = Depends(get_depo)):
    return depo.uye_ara(q)
