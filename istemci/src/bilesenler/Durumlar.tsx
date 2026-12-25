export function Yukleniyor() {
  return (
    <p className="yukleniyor" role="status">
      Yükleniyor…
    </p>
  );
}

export function HataMesaji({ mesaj }: { mesaj: string }) {
  return mesaj ? (
    <p className="bildirim hata" role="alert">
      {mesaj}
    </p>
  ) : null;
}

export function BilgiMesaji({ mesaj }: { mesaj: string }) {
  return mesaj ? (
    <p className="bildirim basari" role="status">
      {mesaj}
    </p>
  ) : null;
}
