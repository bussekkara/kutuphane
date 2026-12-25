export function RafEtiketi({ raftaSayisi }: { raftaSayisi: number }) {
  return raftaSayisi > 0 ? (
    <span className="etiket yesil">Rafta {raftaSayisi} adet</span>
  ) : (
    <span className="etiket turuncu">Rafta yok</span>
  );
}
