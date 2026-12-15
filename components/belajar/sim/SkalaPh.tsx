import { useState } from "react";
import Frame, { G, simButton, simChip, simGhost } from "./Frame";
import { Feedback, MUTED, Readout, range } from "./Parts";
import { num } from "../../../lib/sim/num-id";
import { SAMPEL, encer, hidroksida, hidronium, lakmus, poh, sifat, warnaUniversal } from "../../../lib/sim/ph";

const sains = (x: number) => {
  const e = Math.floor(Math.log10(x) + 1e-9);
  const m = x / 10 ** e;
  return `${num(m, 1)}×10${e < 0 ? "⁻" : ""}${String(Math.abs(e)).replace(/\d/g, (c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+c])}`;
};
const LAK: Record<string, string> = { merah: "#e5484d", ungu: "#9b7bd3", biru: "#4a7be0" };
const BAR = Array.from({ length: 29 }, (_, i) => i / 2);

export default function SkalaPh({ title }: { title: string }) {
  const [ph, setPh] = useState(7);
  const [n, setN] = useState(0);
  const [jenis, setJenis] = useState<"asam" | "basa">("asam");
  const sampel = SAMPEL.find((s) => s.ph === ph);
  const lak = lakmus(ph);
  const d = encer(1, n, jenis);
  const uni = warnaUniversal(ph);
  const pesan = sampel ? `${sampel.nama} ber-pH ${num(ph, 1)}: ${sifat(ph)}, lakmus ${lak === "ungu" ? "tidak banyak berubah (ungu)" : lak}.`
    : `pH ${num(ph, 1)} bersifat ${sifat(ph)}; [H⁺] ${sains(hidronium(ph))} M, setiap turun 1 pH berarti 10× lebih banyak H⁺.`;
  const x = n;
  const jebakan = x >= 7 ? (x > 7 ? `Rumus sederhana menghasilkan pH ${num(d.naif, 1)}, tetapi ${jenis === "asam" ? "asam" : "basa"} tidak pernah melewati 7; pH sebenarnya ${num(d.ph, 2)}.` : `Mendekati 7: air ikut menyumbang 10⁻⁷ M ion, jadi pH sebenarnya ${num(d.ph, 2)}.`) : `Tiap 10× pengenceran menggeser pH 1 satuan (${num(d.ph, 2)}).`;

  return (
    <Frame title={title} hint="Pilih sampel atau geser pH: konsentrasi ion, lakmus, dan indikator universal ikut berubah.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 150" role="img" aria-label={`Skala pH 0 sampai 14, penanda di pH ${num(ph, 1)}`} className="h-auto w-full">
          {BAR.map((p) => <rect key={p} x={12 + (p / 14) * 336} y="34" width={336 / 28 + 0.6} height="28" fill={warnaUniversal(p)} />)}
          {[0, 7, 14].map((p) => <text key={p} x={12 + (p / 14) * 336} y="80" fontSize="11" fill={MUTED} textAnchor="middle">{p}</text>)}
          <path d={`M${12 + (ph / 14) * 336} 66l-7 12h14z`} fill="#e8efd6" />
          <text x="12" y="26" fontSize="10" fill={MUTED}>asam</text>
          <text x="180" y="26" fontSize="10" fill={MUTED} textAnchor="middle">netral</text>
          <text x="348" y="26" fontSize="10" fill={MUTED} textAnchor="end">basa</text>
          {/* tabung indikator universal */}
          <path d="M120 98h30v38a15 15 0 0 1-30 0z" fill={uni} stroke="#e8efd6" strokeWidth="2.5" />
          <text x="135" y="146" fontSize="10" fill={MUTED} textAnchor="middle">universal</text>
          {/* kertas lakmus */}
          <rect x="190" y="98" width="30" height="44" rx="3" fill={LAK[lak]} stroke="#e8efd6" strokeWidth="2.5" />
          <text x="205" y="146" fontSize="10" fill={MUTED} textAnchor="middle">lakmus</text>
          <text x="232" y="122" fontSize="12" fill={G} fontWeight="700">{sampel?.nama ?? "Bebas"}</text>
        </svg>
        <div className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <Readout label="pH" value={num(ph, 1)} />
          <Readout label="pOH" value={num(poh(ph), 1)} />
          <Readout label="[H⁺] (M)" value={sains(hidronium(ph))} />
          <Readout label="[OH⁻] (M)" value={sains(hidroksida(ph))} />
        </div>
        <Feedback>{pesan}</Feedback>
      </div>

      <label className="mt-4 grid gap-1 text-sm font-bold">pH: {num(ph, 1)}
        <input type="range" min={0} max={14} step={0.1} value={ph} onChange={(e) => setPh(+e.target.value)} className={range} />
      </label>
      <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Sampel">
        {SAMPEL.map((s) => <button key={s.id} className={`${simChip} bg-zinc-800`} aria-pressed={ph === s.ph} onClick={() => setPh(s.ph)}>{s.nama}</button>)}
      </div>
      <p className="mt-1 text-sm text-zinc-400">pH + pOH = 14 → {num(ph, 1)} + {num(poh(ph), 1)} = 14; [H⁺] = 10<sup>−{num(ph, 1)}</sup> = {sains(hidronium(ph))} M</p>

      <div className="sim-stage mt-4 p-3 sm:p-4">
        <p className="text-sm font-bold">Pengenceran 10×: {jenis === "asam" ? "HCl" : "NaOH"} 1 M</p>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Pengenceran" value={`${n} kali`} />
          <Readout label="pH rumus −log c" value={num(d.naif, 1)} />
          <Readout label="pH sebenarnya" value={num(d.ph, 2)} />
        </div>
        <Feedback tone={n >= 7 ? "hot" : "info"}>{jebakan}</Feedback>
        <div className="mt-2 flex flex-wrap gap-2">
          <button className={simButton} onClick={() => setN((x) => Math.min(10, x + 1))} disabled={n >= 10}>Encerkan 10×</button>
          <button className={simGhost} onClick={() => setN(0)}>Ulang</button>
          <button className={simGhost} onClick={() => { setJenis(jenis === "asam" ? "basa" : "asam"); setN(0); }}>Ganti ke {jenis === "asam" ? "NaOH" : "HCl"}</button>
        </div>
        <p className="mt-2 text-sm text-zinc-400">c = 1 M / 10<sup>{n}</sup> = {sains(d.c)} M → pH = −log c = {num(d.naif, 1)}</p>
      </div>
    </Frame>
  );
}
