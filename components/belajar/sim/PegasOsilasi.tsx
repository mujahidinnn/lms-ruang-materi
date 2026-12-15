/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useReducer, useRef, useState } from "react";
import Frame, { G, reducedMotion, simButton, simChip, simGhost } from "./Frame";
import { BLUE, HOT, Readout, Status, range, useFixedLoop } from "./simKit";
import { G as GR, create, criticalDamping, energy, frequency, hooke, period, step } from "../../../lib/sim/pegas";
import { n } from "../../../lib/sim/num";

const DT = 1 / 240;
const WIN = 6; // detik pada grafik
const AMAX = 0.15;
const PX = 400; // piksel per meter
type Mode = "h" | "v" | "hooke";
type Row = { m: number; f: number; dx: number };

const zig = (x1: number, y1: number, x2: number, y2: number, coils = 10, amp = 9) => {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  let d = `M${x1} ${y1}`;
  for (let i = 1; i <= coils * 2; i++) {
    const f = (i - 0.5) / (coils * 2), s = i % 2 ? amp : -amp;
    d += `L${(x1 + (x2 - x1) * f - uy * s).toFixed(1)} ${(y1 + (y2 - y1) * f + ux * s).toFixed(1)}`;
  }
  return d + `L${x2} ${y2}`;
};

export default function PegasOsilasi({ title }: { title: string }) {
  const [mode, setMode] = useState<Mode>("h");
  const [m, setM] = useState(0.5);
  const [k, setK] = useState(20);
  const [A, setA] = useState(0.1);
  const [c, setC] = useState(0);
  const [run, setRun] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [, force] = useReducer((q: number) => q + 1, 0);
  const sim = useRef(create(0.1));
  const hist = useRef<[number, number][]>([[0, 0.1]]);
  const tick = useRef(0);
  const still = reducedMotion();
  const s = sim.current;
  const p = { m, k, c };

  const reset = (a = A) => { sim.current = create(a); hist.current = [[0, a]]; tick.current = 0; setRun(false); force(); };
  const adv = () => {
    step(s, p, DT);
    if (++tick.current % 4 === 0) { hist.current.push([s.t, s.x]); if (hist.current.length > WIN * 60 + 60) hist.current.shift(); }
    return true;
  };
  useFixedLoop(run && !still && mode !== "hooke", DT, adv, force);
  const set = <T,>(f: (v: T) => void) => (v: T) => { f(v); reset(); };

  const T = period(m, k);
  const crit = criticalDamping(m, k);
  const e0 = 0.5 * k * A * A;
  const e = energy(s, p);
  const ep = 0.5 * k * s.x * s.x;
  const hk = hooke(m, k);

  const msg = c === 0 ? `Tanpa redaman: amplitudo tetap ${n(A)} m dan energi total tetap ${n(e0, 3)} J; periode tidak bergantung pada simpangan.`
    : c < crit ? `Redaman kecil: amplitudo menyusut, energi tersisa ${n((e / e0) * 100, 0)}% dari awal.`
    : `Redaman ≥ kritis (${n(crit)} N·s/m): pegas kembali ke setimbang tanpa berayun.`;

  // grafik
  const t1 = Math.max(WIN, s.t), t0 = t1 - WIN;
  const gx = (t: number) => 28 + ((t - t0) / WIN) * 324, gy = (x: number) => 55 - (x / (AMAX * 1.05)) * 50;
  const pts = hist.current.filter(([t]) => t >= t0).map(([t, x]) => `${gx(t).toFixed(1)} ${gy(x).toFixed(1)}`);
  const marks = Array.from({ length: Math.floor(t1 / T) + 1 }, (_, i) => i * T).filter((t) => t >= t0);

  const blockX = 190 + s.x * PX, blockY = 95 + s.x * PX;
  const ext = hk.dx * 220;

  return (
    <Frame title={title} hint="Atur k, massa, simpangan, dan redaman: grafik posisi-waktu dan periode berubah; mode Hooke mengukur pertambahan panjang pegas.">
      <div className="mb-3 flex flex-wrap gap-1 rounded-full bg-zinc-800 p-1" role="group" aria-label="Mode">
        {([["h", "Mendatar"], ["v", "Vertikal"], ["hooke", "Hukum Hooke"]] as const).map(([id, l]) => (
          <button key={id} type="button" aria-pressed={mode === id} onClick={() => { setMode(id); reset(); }} className={simChip}>{l}</button>
        ))}
      </div>
      <div className="sim-stage p-3 sm:p-4">
        {mode === "hooke" ? (
          <svg viewBox="0 0 360 180" role="img" aria-label={`Beban ${n(m)} kilogram menarik pegas ${n(hk.dx, 3)} meter`} className="h-auto w-full">
            <path d="M120 8h120" stroke="#e8efd6" strokeWidth="4" strokeLinecap="round" />
            <path d={zig(180, 8, 180, 33 + ext, 9, 10)} fill="none" stroke={G} strokeWidth="2.5" />
            <rect x="162" y={33 + ext} width="36" height="24" rx="4" fill="#e8efd6" /><text x="180" y={49 + ext} fontSize="11" textAnchor="middle" fill="#12140d" fontWeight="800">{n(m)} kg</text>
            <line x1="250" x2="250" y1="33" y2={33 + ext} stroke={HOT} strokeWidth="1.5" strokeDasharray="3 3" />
            <text x="256" y={36 + ext / 2} fontSize="10" fill={HOT} fontWeight="700">Δx = {n(hk.dx, 3)} m</text>
            {Array.from({ length: 11 }, (_, i) => <g key={i}><line x1="300" x2={i % 5 ? 310 : 318} y1={33 + i * 22} y2={33 + i * 22} stroke="#8a9171" /><text x="322" y={36 + i * 22} fontSize="8" fill="#8a9171">{i % 5 ? "" : n(i / 10, 1)}</text></g>)}
            <text x="296" y="14" fontSize="8" fill="#8a9171">penggaris (m)</text>
          </svg>
        ) : (
          <>
            <svg viewBox="0 0 360 172" role="img" aria-label={`Massa ${n(m)} kg di pegas ${mode === "h" ? "mendatar" : "vertikal"}, simpangan ${n(s.x, 3)} meter`} className="h-auto w-full">
              {mode === "h" ? (
                <>
                  <path d="M18 30v90M18 120h330" stroke="#e8efd6" strokeWidth="3" fill="none" strokeLinecap="round" />
                  <path d={zig(18, 90, blockX - 18, 90)} fill="none" stroke={G} strokeWidth="2.5" />
                  <rect x={blockX - 18} y="72" width="36" height="36" rx="4" fill="#e8efd6" />
                  <line x1="190" x2="190" y1="40" y2="125" stroke="#8a9171" strokeDasharray="3 4" />
                </>
              ) : (
                <>
                  <path d="M130 10h100" stroke="#e8efd6" strokeWidth="4" strokeLinecap="round" />
                  <path d={zig(180, 10, 180, blockY - 12)} fill="none" stroke={G} strokeWidth="2.5" />
                  <rect x="162" y={blockY - 12} width="36" height="24" rx="4" fill="#e8efd6" />
                  <line x1="110" x2="250" y1="95" y2="95" stroke="#8a9171" strokeDasharray="3 4" />
                </>
              )}
              <text x="8" y="168" fontSize="10" fill="#8a9171">garis putus-putus = titik setimbang (x = 0)</text>
            </svg>
            <svg viewBox="0 0 360 110" role="img" aria-label="Grafik posisi terhadap waktu" className="mt-2 h-auto w-full">
              <path d="M28 5v100M28 55h324" stroke="#3b4326" fill="none" />
              {marks.map((t) => <g key={t}><line x1={gx(t)} x2={gx(t)} y1="5" y2="105" stroke="#3b4326" strokeDasharray="2 3" /><text x={gx(t) + 2} y="103" fontSize="8" fill="#8a9171">{n(t, 1)}</text></g>)}
              {pts.length > 1 && <polyline points={pts.join(" ")} fill="none" stroke={G} strokeWidth="2" strokeLinejoin="round" />}
              <text x="2" y="10" fontSize="8" fill="#8a9171">x</text>
              <text x="352" y="52" fontSize="8" fill="#8a9171" textAnchor="end">t (s)</text>
            </svg>
          </>
        )}

        {mode === "hooke" ? (
          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            <Readout label="Gaya (F = m·g)" value={`${n(hk.f)} N`} />
            <Readout label="Konstanta (k)" value={`${n(k, 0)} N/m`} color="#e8efd6" />
            <Readout label="Pertambahan (Δx)" value={`${n(hk.dx, 3)} m`} color={HOT} />
          </div>
        ) : (
          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            <Readout label="Periode (T)" value={`${n(T)} s`} />
            <Readout label="Frekuensi (f)" value={`${n(frequency(m, k))} Hz`} color={BLUE} />
            <Readout label="Energi pegas" value={`${n(ep, 3)} J`} color="#e8efd6" />
          </div>
        )}
        <Status>{mode === "hooke"
          ? (rows.length ? `Setiap data memberi F/Δx = ${n(k, 0)} N/m: gaya sebanding dengan pertambahan panjang.` : "Atur beban lalu tekan Catat data: lihat bahwa F/Δx selalu sama.")
          : msg}
        </Status>
        {mode === "hooke" && rows.length > 0 && (
          <div className="mt-2 grid grid-cols-4 gap-1 text-center text-xs tabular-nums text-zinc-300">
            {["m (kg)", "F (N)", "Δx (m)", "F/Δx"].map((h) => <span key={h} className="font-bold text-zinc-400">{h}</span>)}
            {rows.flatMap((r, i) => [n(r.m), n(r.f), n(r.dx, 3), n(r.f / r.dx, 1)].map((v, j) => <span key={`${i}-${j}`}>{v}</span>))}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {mode === "hooke" ? (
          <>
            <button type="button" onClick={() => setRows([...rows.slice(-4), { m, f: hk.f, dx: hk.dx }])} className={simButton}>Catat data</button>
            <button type="button" onClick={() => setRows([])} className={simGhost}>Hapus data</button>
          </>
        ) : (
          <>
            {still
              ? <button type="button" onClick={() => { for (let i = 0; i < 60; i++) adv(); force(); }} className={simButton}>Maju 0,25 s</button>
              : <button type="button" onClick={() => setRun(!run)} className={simButton}>{run ? "Jeda" : s.t > 0 ? "Lanjut" : "Lepas"}</button>}
            <button type="button" onClick={() => reset()} className={simGhost}>Ulangi</button>
          </>
        )}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-bold">{mode === "hooke" ? "Beban" : "Massa"} (m): {n(m)} kg
          <input type="range" min={0.1} max={mode === "hooke" ? 1 : 2} step={0.05} value={m} onChange={(ev) => set(setM)(+ev.target.value)} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Konstanta pegas (k): {n(k, 0)} N/m
          <input type="range" min={10} max={100} step={1} value={k} onChange={(ev) => set(setK)(+ev.target.value)} className={range} />
        </label>
        {mode !== "hooke" && (
          <>
            <label className="grid gap-1 text-sm font-bold">Simpangan awal (A): {n(A)} m
              <input type="range" min={0.02} max={AMAX} step={0.01} value={A} onChange={(ev) => { const v = +ev.target.value; setA(v); reset(v); }} className={range} />
            </label>
            <label className="grid gap-1 text-sm font-bold">Redaman (c): {n(c)} N·s/m
              <input type="range" min={0} max={2} step={0.05} value={c} onChange={(ev) => set(setC)(+ev.target.value)} className={range} />
            </label>
          </>
        )}
      </div>
      <p className="mt-1 text-sm text-zinc-400">
        {mode === "hooke"
          ? <>F = k·Δx → Δx = m·g / k = {n(m)}·{n(GR, 1)} / {n(k, 0)} = <strong className="text-current">{n(hk.dx, 3)} m</strong></>
          : <>T = 2π√(m/k) = 2π√({n(m)}/{n(k, 0)}) = <strong className="text-current">{n(T)} s</strong>; f = 1/T = <strong className="text-current">{n(frequency(m, k))} Hz</strong>; Ep = ½·k·x² = <strong className="text-current">{n(ep, 3)} J</strong></>}
      </p>
    </Frame>
  );
}
