/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useReducer, useRef, useState } from "react";
import Frame, { G, reducedMotion, simButton, simChip, simGhost } from "./Frame";
import { BLUE, HOT, Readout, Status, range, useFixedLoop } from "./simKit";
import { create, measure, periodExact, periodSmall, step } from "../../../lib/sim/bandul";
import { n } from "../../../lib/sim/num";

const DT = 1 / 240;
const PIV = { x: 180, y: 14 };
const PLANETS = [["Bumi", 9.8], ["Bulan", 1.62], ["Mars", 3.71]] as const;
type Row = { deg: number; L: number; g: number; T: number };

export default function Bandul({ title }: { title: string }) {
  const [L, setL] = useState(1);
  const [deg, setDeg] = useState(60);
  const [g, setG] = useState(9.8);
  const [run, setRun] = useState(false);
  const [fast, setFast] = useState(false);
  const [measuring, setMeasuring] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [, force] = useReducer((q: number) => q + 1, 0);
  const sim = useRef(create(60));
  const still = reducedMotion();
  const s = sim.current;

  const reset = (d = deg) => { sim.current = create(d); setRun(false); setMeasuring(false); force(); };
  const record = (T: number) => setRows((r) => [...r.slice(-3), { deg, L, g, T }]);
  useFixedLoop(run && !still, DT, () => { step(s, L, g, DT); return !(measuring && s.T); }, () => {
    force();
    if (measuring && s.T) { record(s.T); setMeasuring(false); setRun(false); }
  }, fast ? 5 : 1);
  const startMeasure = () => {
    if (still) { sim.current = create(deg); const T = measure(L, g, deg); record(T); force(); return; }
    sim.current = create(deg); setMeasuring(true); setRun(true); force();
  };

  const T0 = periodSmall(L, g);
  const Tx = periodExact(L, g, deg);
  const pct = (Tx / T0 - 1) * 100;
  const Tm = s.T || (rows.length && rows[rows.length - 1].deg === deg && rows[rows.length - 1].L === L && rows[rows.length - 1].g === g ? rows[rows.length - 1].T : 0);
  const th0 = (deg * Math.PI) / 180;
  const ghost = th0 * Math.cos(Math.sqrt(g / L) * s.t);
  const R = 20 + 75 * L;
  const pos = (th: number) => [PIV.x + R * Math.sin(th), PIV.y + R * Math.cos(th)];
  const [bx, by] = pos(s.th), [gx, gy] = pos(ghost);
  const msg = measuring ? `Mengukur: ayunan ${Math.min(Math.max(s.cross - 1, 0), 10)} dari 10…`
    : deg <= 10 ? `Sudut kecil: periode sebenarnya hanya ${n(pct, 1)}% beda dari rumus, jadi T = 2π√(L/g) akurat.`
    : `Pada ${deg}° periode sebenarnya ${n(pct, 1)}% lebih panjang dari rumus; bandul biru (sudut kecil) makin tertinggal.`;

  return (
    <Frame title={title} hint="Ayunkan bandul dari sudut besar dan bandingkan periode hasil simulasi dengan rumus sudut kecil T = 2π√(L/g).">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 200" role="img" aria-label={`Bandul panjang ${n(L)} meter pada sudut ${n((s.th * 180) / Math.PI, 0)} derajat`} className="h-auto w-full">
          <path d={`M${pos(-th0).join(" ")}A${R} ${R} 0 0 0 ${pos(th0).join(" ")}`} fill="none" stroke="#3b4326" strokeDasharray="3 4" />
          <line x1={PIV.x} x2={PIV.x} y1={PIV.y} y2={PIV.y + R} stroke="#3b4326" strokeDasharray="2 4" />
          <path d="M150 14h60" stroke="#e8efd6" strokeWidth="4" strokeLinecap="round" />
          <line x1={PIV.x} y1={PIV.y} x2={gx} y2={gy} stroke={BLUE} strokeWidth="1.5" strokeDasharray="4 3" opacity="0.8" />
          <circle cx={gx} cy={gy} r="9" fill="none" stroke={BLUE} strokeWidth="2" strokeDasharray="3 3" />
          <line x1={PIV.x} y1={PIV.y} x2={bx} y2={by} stroke="#e8efd6" strokeWidth="2" />
          <circle cx={bx} cy={by} r="11" fill={G} stroke="#12140d" strokeWidth="2" />
          <text x="8" y="194" fontSize="10" fill="#8a9171">hijau = simulasi; biru putus-putus = hampiran sudut kecil</text>
        </svg>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="T rumus" value={`${n(T0)} s`} color={BLUE} />
          <Readout label="T ukur (10 ayunan)" value={Tm ? `${n(Tm)} s` : "–"} />
          <Readout label="Selisih" value={`${pct >= 0 ? "+" : ""}${n(pct, 1)}%`} color={pct > 3 ? HOT : G} />
        </div>
        <Status hot={!measuring && pct > 3}>{msg}</Status>
        {rows.length > 0 && (
          <div className="mt-2 grid grid-cols-4 gap-1 text-center text-xs tabular-nums text-zinc-300">
            {["θ₀", "L / g", "T ukur", "T rumus"].map((h) => <span key={h} className="font-bold text-zinc-400">{h}</span>)}
            {rows.flatMap((r, i) => [`${r.deg}°`, `${n(r.L)}/${n(r.g, 1)}`, `${n(r.T)} s`, `${n(periodSmall(r.L, r.g))} s`].map((v, j) => <span key={`${i}-${j}`}>{v}</span>))}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {still
          ? <button type="button" onClick={() => { for (let i = 0; i < 60; i++) step(s, L, g, DT); force(); }} className={simGhost}>Maju 0,25 s</button>
          : <button type="button" onClick={() => setRun(!run)} className={simButton}>{run ? "Jeda" : s.t > 0 ? "Lanjut" : "Ayunkan"}</button>}
        <button type="button" onClick={startMeasure} className={simButton}>Ukur 10 ayunan</button>
        <button type="button" onClick={() => reset()} className={simGhost}>Ulangi</button>
        {!still && <button type="button" aria-pressed={fast} onClick={() => setFast(!fast)} className={`${simChip} border-2 border-zinc-700`}>Cepat ×5</button>}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-bold">Panjang tali (L): {n(L)} m
          <input type="range" min={0.2} max={2} step={0.05} value={L} onChange={(ev) => { setL(+ev.target.value); reset(); }} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Sudut awal (θ₀): {deg}°
          <input type="range" min={5} max={80} step={1} value={deg} onChange={(ev) => { const v = +ev.target.value; setDeg(v); reset(v); }} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold sm:col-span-2">Percepatan gravitasi (g): {n(g, 2)} m/s²
          <input type="range" min={1} max={25} step={0.01} value={g} onChange={(ev) => { setG(+ev.target.value); reset(); }} className={range} />
        </label>
        <div className="flex flex-wrap gap-1 sm:col-span-2" role="group" aria-label="Pilih gravitasi">
          {PLANETS.map(([name, v]) => <button key={name} type="button" aria-pressed={g === v} onClick={() => { setG(v); reset(); }} className={simChip}>{name} {n(v, 2)}</button>)}
        </div>
      </div>
      <p className="mt-1 text-sm text-zinc-400">T = 2π√(L/g) = 2π√({n(L)}/{n(g, 2)}) = <strong className="text-current">{n(T0)} s</strong>; periode sebenarnya (sudut {deg}°) = <strong className="text-current">{n(Tx)} s</strong></p>
    </Frame>
  );
}
