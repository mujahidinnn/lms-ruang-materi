/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useReducer, useRef, useState } from "react";
import Frame, { G, reducedMotion, simButton, simGhost } from "./Frame";
import { BLUE, HOT, Readout, Status, range, useFixedLoop } from "./simKit";
import { G as GR, H1, TRACK_W, X_MAX, X_MIN, create, energies, height, needed, setMass, step } from "../../../lib/sim/energi";
import { n } from "../../../lib/sim/num";

const DT = 1 / 240;
const SX = 336 / TRACK_W, SY = 22, X0 = 12, Y0 = 150;
const px = (x: number) => X0 + x * SX;
const py = (h: number) => Y0 - h * SY;
const trackPath = (top2: number) =>
  Array.from({ length: 111 }, (_, i) => `${i ? "L" : "M"}${px(i / 10).toFixed(1)} ${py(height(i / 10, top2)).toFixed(1)}`).join("");

export default function EnergiRollerCoaster({ title }: { title: string }) {
  const [m, setM] = useState(2);
  const [mu, setMu] = useState(0);
  const [x0, setX0] = useState(3);
  const [top2, setTop2] = useState(3.5);
  const [run, setRun] = useState(false);
  const [, force] = useReducer((c: number) => c + 1, 0);
  const sim = useRef(create(3, 2, 0, 3.5));
  const still = reducedMotion();
  const s = sim.current;

  const reset = (x = x0, t2 = top2) => { sim.current = create(x, m, mu, t2); setRun(false); force(); };
  const pick = (x: number) => { const v = Math.min(X_MAX, Math.max(X_MIN, Math.round(x * 10) / 10)); setX0(v); reset(v); };
  useFixedLoop(run && !still, DT, () => { step(s, DT); return !s.done; }, () => { force(); if (s.done) setRun(false); });
  const advance = () => { for (let i = 0; i < 60; i++) step(s, DT); force(); };

  const e = energies(s);
  const scale = m * GR * H1;
  const need = needed(s);
  const h = height(s.x, top2);
  const a = (Math.atan2(-(height(s.x + 0.01, top2) - height(s.x - 0.01, top2)) * SY, 0.02 * SX) * 180) / Math.PI;
  const started = s.t > 0;
  const msg = s.done === 1 ? "Lolos! Kereta melewati puncak bukit kedua."
    : s.done === 2 ? `Kereta berhenti: ${n(e.heat)} J dari ${n(s.e0)} J energi awal menjadi kalor.`
    : s.back ? `Berbalik sebelum puncak: Em ${n(e.em)} J kurang dari ${n(need)} J yang dibutuhkan bukit kedua.`
    : !started ? (mu === 0 ? "Tarik kereta ke titik awal lalu tekan Jalankan: tanpa gesekan, Em akan tetap." : "Ada gesekan: sebagian Em akan berubah jadi kalor sepanjang jalan.")
    : mu === 0 ? `Em tetap ${n(e.em)} J: yang berkurang di Ep muncul sebagai Ek, dan sebaliknya.`
    : `Em turun jadi ${n(e.em)} J dari ${n(s.e0)} J; ${n(e.heat)} J sudah menjadi kalor.`;

  const bars: [string, number, string][] = [["Ep", e.ep, G], ["Ek", e.ek, BLUE], ["Em", e.em, "#e8efd6"], ["Kalor", e.heat, HOT]];

  return (
    <Frame title={title} hint="Pilih titik awal kereta, atur massa dan gesekan, lalu lihat Ep, Ek, dan Em bertukar; bisakah ia melewati bukit kedua?">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 170" role="img" aria-label={`Kereta di lintasan bukit, tinggi ${n(h)} meter, energi mekanik ${n(e.em)} joule`} className="h-auto w-full touch-pan-y select-none"
          onPointerDown={(ev) => { ev.currentTarget.setPointerCapture(ev.pointerId); at(ev); }}
          onPointerMove={(ev) => { if (ev.buttons) at(ev); }}>
          <path d={`${trackPath(top2)}L${px(TRACK_W)} 168L${X0} 168Z`} fill="#1d2213" />
          <path d={trackPath(top2)} fill="none" stroke="#e8efd6" strokeWidth="3" strokeLinejoin="round" />
          <line x1={X0} x2={348} y1={py(need / (m * GR))} y2={py(need / (m * GR))} stroke={BLUE} strokeWidth="1" strokeDasharray="4 4" opacity="0.6" />
          <text x="346" y={py(top2) - 5} fontSize="9" textAnchor="end" fill={BLUE}>puncak 2: {n(top2, 1)} m</text>
          <line x1={px(X_MIN)} x2={px(X_MAX)} y1="164" y2="164" stroke="#3b4326" strokeWidth="6" strokeLinecap="round" />
          <circle cx={px(x0)} cy="164" r="6" fill={G} />
          <g transform={`translate(${px(s.x).toFixed(1)} ${py(h).toFixed(1)}) rotate(${a.toFixed(1)})`}>
            <rect x="-11" y="-13" width="22" height="10" rx="3" fill={G} stroke="#12140d" strokeWidth="1.5" />
            <circle cx="-6" cy="-2" r="3" fill="#e8efd6" /><circle cx="6" cy="-2" r="3" fill="#e8efd6" />
          </g>
          <text x="8" y="12" fontSize="10" fill="#8a9171">seret / ketuk lintasan untuk titik awal</text>
        </svg>

        <div className="mt-2 grid gap-1.5">
          {bars.map(([l, v, c]) => (
            <div key={l} className="grid grid-cols-[2.6rem_1fr_4.2rem] items-center gap-2 text-xs">
              <span className="font-bold" style={{ color: c }}>{l}</span>
              <span className="h-3 overflow-hidden rounded-full bg-[#1d2213]"><span className="block h-full rounded-full" style={{ width: `${Math.min(100, (v / scale) * 100)}%`, background: c }} /></span>
              <span className="text-right font-bold tabular-nums text-zinc-300">{n(v, 1)} J</span>
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <Readout label="Tinggi (h)" value={`${n(h)} m`} />
          <Readout label="Laju (v)" value={`${n(Math.abs(s.u))} m/s`} color={BLUE} />
          <Readout label="Em awal" value={`${n(s.e0, 1)} J`} color="#e8efd6" />
        </div>
        <Status hot={s.back}>{msg}</Status>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {still
          ? <button type="button" onClick={advance} disabled={!!s.done} className={simButton}>Maju 0,25 s</button>
          : <button type="button" onClick={() => setRun(!run)} disabled={!!s.done} className={simButton}>{run ? "Jeda" : started ? "Lanjut" : "Jalankan"}</button>}
        <button type="button" onClick={() => reset()} className={simGhost}>Ulangi</button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-bold">Massa (m): {n(m, 1)} kg
          <input type="range" min={0.5} max={5} step={0.5} value={m} onChange={(ev) => { const v = +ev.target.value; setM(v); setMass(s, v); force(); }} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Gesekan (μ): {n(mu)}{mu === 0 ? " (kekal)" : ""}
          <input type="range" min={0} max={0.3} step={0.01} value={mu} onChange={(ev) => { const v = +ev.target.value; setMu(v); s.mu = v; force(); }} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Titik awal (x): {n(x0, 1)} m
          <input type="range" min={X_MIN} max={X_MAX} step={0.1} value={x0} onChange={(ev) => pick(+ev.target.value)} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Tinggi bukit 2: {n(top2, 1)} m
          <input type="range" min={1} max={6} step={0.1} value={top2} onChange={(ev) => { const v = +ev.target.value; setTop2(v); reset(x0, v); }} className={range} />
        </label>
      </div>
      <p className="mt-1 text-sm text-zinc-400">Ep = m·g·h = {n(m, 1)}·{n(GR, 1)}·{n(h)} = <strong className="text-current">{n(e.ep, 1)} J</strong>; Ek = ½·m·v² = ½·{n(m, 1)}·{n(Math.abs(s.u))}² = <strong className="text-current">{n(e.ek, 1)} J</strong>; Em = Ep + Ek = <strong className="text-current">{n(e.em, 1)} J</strong></p>
    </Frame>
  );

  function at(ev: React.PointerEvent<SVGSVGElement>) {
    const r = ev.currentTarget.getBoundingClientRect();
    pick(((ev.clientX - r.left) / r.width * 360 - X0) / SX);
  }
}
