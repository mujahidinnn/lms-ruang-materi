import { useMemo, useState } from "react";
import Frame, { G, simChip, simButton, simGhost } from "./Frame";
import { Feedback, MUTED, Readout, range } from "./Parts";
import { useFixedStep } from "./useFixedStep";
import { num } from "../../../lib/sim/num-id";
import { INDIKATOR, cocok, fase, kurva, ph, ve, warna, type Asam } from "../../../lib/sim/titrasi";

const GX = 40, GY = 10, GW = 304, GH = 150;

export default function TitrasiPh({ title }: { title: string }) {
  const [asam, setAsam] = useState<Asam>("kuat");
  const [ca, setCa] = useState(0.1);
  const [va, setVa] = useState(25);
  const [cb, setCb] = useState(0.1);
  const [indId, setIndId] = useState("pp");
  const [vb, setVb] = useState(0);
  const [jalan, setJalan] = useState(false);
  const t = { asam, ca, va, cb };
  const e = ve(t);
  const xmax = Math.max(5, Math.ceil((1.6 * e) / 5) * 5);
  const ind = INDIKATOR.find((i) => i.id === indId)!;
  const p = ph(t, vb);
  const f = fase(t, vb);
  const penuh = useMemo(() => kurva(t, xmax), [asam, ca, va, cb, xmax]); // eslint-disable-line react-hooks/exhaustive-deps
  const reset = () => { setVb(0); setJalan(false); };
  const ubah = <T,>(set: (v: T) => void) => (v: T) => { set(v); reset(); };

  useFixedStep(jalan, 1 / 30, (dt) => {
    const nx = Math.min(xmax, vb + (xmax / 14) * dt);
    setVb(nx);
    if (nx >= xmax) { setJalan(false); return false; }
  });

  const sx = (v: number) => GX + (v / xmax) * GW;
  const sy = (h: number) => GY + GH - (h / 14) * GH;
  const garis = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`).join("");
  const tumbuh = penuh.filter(([x]) => x <= vb);
  const sisaBuret = 1 - vb / xmax;
  const cairan = warna(ind, p);

  const nA = ca * va, nB = cb * vb, V = va + vb;
  const rumus = f === "awal"
    ? asam === "kuat" ? `[H⁺] = ${num(ca, 2)} M → pH = ${num(p, 2)}` : `Ka = [H⁺][A⁻]/[HA] = 1,8×10⁻⁵ dengan Ca = ${num(ca, 2)} M → pH = ${num(p, 2)}`
    : f === "sebelum" && asam === "kuat" ? `[H⁺] = (${num(nA, 2)} − ${num(nB, 2)}) mmol / ${num(V, 1)} mL → pH = ${num(p, 2)}`
    : f === "sebelum" ? `Penyangga: pH = pKa + log(${num(nB, 2)} / ${num(nA - nB, 2)}) = ${num(p, 2)}`
    : f === "ekuivalen" && asam === "kuat" ? `Garam netral NaCl: [H⁺] = [OH⁻] = 10⁻⁷ → pH = ${num(p, 2)}`
    : f === "ekuivalen" ? `Garam CH₃COONa terhidrolisis: [OH⁻] = √(Kw/Ka·[garam]) → pH = ${num(p, 2)}`
    : `[OH⁻] = (${num(nB, 2)} − ${num(nA, 2)}) mmol / ${num(V, 1)} mL → pH = ${num(p, 2)}`;
  const pesan = f === "awal" ? `Belum ada basa: larutan ${asam === "kuat" ? "asam kuat" : "asam lemah"} ber-pH ${num(p, 2)}. Teteskan NaOH.`
    : f === "sebelum" ? `Basa masih kurang (${num(vb, 1)} dari ${num(e, 1)} mL): larutan masih asam, pH ${num(p, 2)}.`
    : f === "ekuivalen" ? `Titik ekuivalen di ${num(e, 1)} mL: asam habis bereaksi, pH ${num(p, 2)}${asam === "lemah" ? " (di atas 7 karena garam basa)" : ""}.`
    : `Lewat titik ekuivalen: kelebihan NaOH membuat pH ${num(p, 2)}. ${ind.lo <= p && p <= ind.hi ? "Indikator sedang berubah warna." : ""}`;
  const pas = cocok(t, ind);

  return (
    <Frame title={title} hint="Teteskan NaOH ke asam dan lihat kurva pH tumbuh; pilih indikator yang berubah warna tepat di titik ekuivalen.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 150" role="img" aria-label={`Buret berisi NaOH menetes ke labu berisi asam; terpakai ${num(vb, 1)} mL, warna indikator ${ind.nama}`} className="h-auto w-full">
          <rect x="165" y="6" width="30" height="86" rx="4" fill="none" stroke="#e8efd6" strokeWidth="2.5" />
          <rect x="167" y={8 + 82 * (1 - sisaBuret)} width="26" height={82 * sisaBuret} fill="#7dd3fc" opacity="0.55" />
          <path d="M180 92v10" stroke="#e8efd6" strokeWidth="3" />
          {jalan && <circle cx="180" cy="108" r="3" fill="#7dd3fc" className="sim-blink" />}
          <path d="M160 118h40l24 26h-88z" fill={cairan} stroke="#e8efd6" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M165 112h30v6h-30z" fill="none" stroke="#e8efd6" strokeWidth="2.5" />
          <text x="130" y="30" fontSize="11" fill={MUTED} textAnchor="end">NaOH {num(cb, 2)} M</text>
          <text x="130" y="44" fontSize="11" fill={G} fontWeight="700" textAnchor="end">{num(vb, 1)} mL</text>
          <text x="232" y="132" fontSize="11" fill={MUTED}>{asam === "kuat" ? "HCl" : "CH₃COOH"}</text>
          <text x="232" y="146" fontSize="11" fill="#e8efd6">{num(va, 0)} mL · {num(ca, 2)} M</text>
        </svg>

        <svg viewBox="0 0 360 190" role="img" aria-label={`Kurva titrasi pH terhadap volume NaOH, titik ekuivalen di ${num(e, 1)} mL`} className="mt-2 h-auto w-full">
          {[0, 7, 14].map((h) => <g key={h}><path d={`M${GX} ${sy(h)}H${GX + GW}`} stroke="#3b4326" strokeWidth="1" strokeDasharray={h === 7 ? "4 3" : undefined} /><text x={GX - 6} y={sy(h) + 4} fontSize="10" fill={MUTED} textAnchor="end">{h}</text></g>)}
          <rect x={GX} y={sy(ind.hi)} width={GW} height={sy(ind.lo) - sy(ind.hi)} fill={ind.basa} opacity="0.18" />
          <path d={garis(penuh)} fill="none" stroke="#3b4326" strokeWidth="2" />
          <path d={`M${sx(e)} ${GY}V${GY + GH}`} stroke="#ff6b4a" strokeWidth="1.5" strokeDasharray="4 3" />
          <text x={sx(e) + (e / xmax > 0.7 ? -4 : 4)} y={GY + 12} fontSize="10" fill="#ff6b4a" textAnchor={e / xmax > 0.7 ? "end" : "start"}>ekuivalen</text>
          {tumbuh.length > 1 && <path d={garis(tumbuh)} fill="none" stroke={G} strokeWidth="3" strokeLinejoin="round" />}
          <circle cx={sx(vb)} cy={sy(p)} r="5" fill={cairan} stroke="#e8efd6" strokeWidth="2" />
          <text x={GX} y="184" fontSize="10" fill={MUTED}>0</text>
          <text x={GX + GW} y="184" fontSize="10" fill={MUTED} textAnchor="end">{num(xmax, 0)} mL NaOH</text>
          <text x="6" y="12" fontSize="10" fill={MUTED}>pH</text>
        </svg>

        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="pH" value={num(p, 2)} />
          <Readout label="Volume NaOH" value={`${num(vb, 1)} mL`} />
          <Readout label="V ekuivalen" value={`${num(e, 1)} mL`} />
        </div>
        <Feedback tone={f === "ekuivalen" ? "good" : "info"}>{pesan}</Feedback>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button className={simButton} onClick={() => setJalan((j) => !j)} disabled={vb >= xmax}>{jalan ? "Jeda" : "Teteskan"}</button>
        <button className={simGhost} onClick={reset}>Ulang</button>
        <div className="flex flex-wrap rounded-full bg-zinc-800" role="group" aria-label="Jenis asam">
          <button className={simChip} aria-pressed={asam === "kuat"} onClick={() => ubah(setAsam)("kuat")}>HCl (kuat)</button>
          <button className={simChip} aria-pressed={asam === "lemah"} onClick={() => ubah(setAsam)("lemah")}>CH₃COOH (lemah)</button>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap rounded-3xl bg-zinc-800 sm:inline-flex sm:rounded-full" role="group" aria-label="Indikator">
        {INDIKATOR.map((i) => <button key={i.id} className={simChip} aria-pressed={i.id === indId} onClick={() => setIndId(i.id)}>{i.nama} ({num(i.lo, 1)}–{num(i.hi, 1)})</button>)}
      </div>
      <p className="mt-1 text-sm text-zinc-400">{pas ? `${ind.nama} cocok: berubah warna di dalam lonjakan pH sekitar titik ekuivalen.` : `${ind.nama} kurang cocok: berubah warna di luar lonjakan pH sekitar titik ekuivalen.`}</p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-bold">Volume NaOH diteteskan: {num(vb, 1)} mL
          <input type="range" min={0} max={xmax} step={xmax / 200} value={vb} onChange={(ev) => { setJalan(false); setVb(+ev.target.value); }} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Volume asam: {va} mL
          <input type="range" min={10} max={50} step={5} value={va} onChange={(ev) => ubah(setVa)(+ev.target.value)} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Konsentrasi asam: {num(ca, 2)} M
          <input type="range" min={0.05} max={0.2} step={0.05} value={ca} onChange={(ev) => ubah(setCa)(+ev.target.value)} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Konsentrasi NaOH: {num(cb, 2)} M
          <input type="range" min={0.05} max={0.2} step={0.05} value={cb} onChange={(ev) => ubah(setCb)(+ev.target.value)} className={range} />
        </label>
      </div>
      <p className="mt-2 text-sm text-zinc-400">{rumus}</p>
    </Frame>
  );
}
