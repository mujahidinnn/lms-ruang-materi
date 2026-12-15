/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useRef, useState } from "react";
import Frame, { G, reducedMotion, simButton, simChip, simGhost } from "./Frame";
import { Feedback, INKTEXT, MUTED, Readout, range } from "./Parts";
import { useFixedStep } from "./useFixedStep";
import { MESSAGE, T_MAX, accel, area, extent, kind, pos, vel, type Mode } from "../../../lib/sim/gerak";
import { num } from "../../../lib/sim/num-id";

const STEP = 1 / 60;
const L = 46, R = 350, TOP = 16, BOT = 88;

function Graph({ fn, now, label, shade }: { fn: (t: number) => number; now: number; label: string; shade?: boolean }) {
  const [lo, hi] = extent(fn);
  const X = (t: number) => L + (t / T_MAX) * (R - L);
  const Y = (y: number) => BOT - ((y - lo) / (hi - lo)) * (BOT - TOP);
  const pts = Array.from({ length: 41 }, (_, i) => (i / 40) * T_MAX);
  const line = pts.map((t, i) => `${i ? "L" : "M"}${X(t).toFixed(1)} ${Y(fn(t)).toFixed(1)}`).join("");
  const done = pts.filter((t) => t < now);
  const solid = [...done, now].map((t, i) => `${i ? "L" : "M"}${X(t).toFixed(1)} ${Y(fn(t)).toFixed(1)}`).join("");
  const fill = shade && now > 0 ? `${solid}L${X(now).toFixed(1)} ${Y(0).toFixed(1)}L${X(0).toFixed(1)} ${Y(0).toFixed(1)}Z` : "";
  return (
    <svg viewBox="0 0 360 112" role="img" aria-label={`Grafik ${label}, nilai sekarang ${num(fn(now), 1)}`} className="h-auto w-full">
      <text x="4" y="11" fontSize="11" fontWeight="700" fill={G}>{label}</text>
      <path d={`M${L} ${TOP}V${BOT}H${R}`} fill="none" stroke="#3b4326" strokeWidth="2" />
      <line x1={L} x2={R} y1={Y(0)} y2={Y(0)} stroke="#3b4326" strokeDasharray="4 4" />
      <text x={L - 4} y={TOP + 4} fontSize="10" textAnchor="end" fill={MUTED}>{num(hi, 0)}</text>
      <text x={L - 4} y={BOT} fontSize="10" textAnchor="end" fill={MUTED}>{num(lo, 0)}</text>
      <text x={L} y="104" fontSize="10" textAnchor="middle" fill={MUTED}>0</text>
      <text x={R} y="104" fontSize="10" textAnchor="end" fill={MUTED}>{T_MAX} s</text>
      <path d={line} fill="none" stroke="#3b4326" strokeWidth="2" />
      {fill && <path d={fill} fill={G} opacity="0.28" />}
      <path d={solid} fill="none" stroke={G} strokeWidth="3" strokeLinejoin="round" />
      <circle cx={X(now)} cy={Y(fn(now))} r="4.5" fill={INKTEXT} />
    </svg>
  );
}

export default function GrafikGerak({ title }: { title: string }) {
  const [mode, setMode] = useState<Mode>("glb");
  const [v0, setV0] = useState(4);
  const [aIn, setAIn] = useState(2);
  const [run, setRun] = useState(false);
  const t = useRef(0);
  const still = reducedMotion();
  const a = accel(mode, aIn);
  const redraw = useFixedStep(run && !still, STEP, (dt) => {
    t.current = Math.min(T_MAX, t.current + dt);
    if (t.current >= T_MAX) { setRun(false); return false; }
  });
  const now = t.current;
  const x = pos(v0, a, now), v = vel(v0, a, now);
  const xs = extent((s) => pos(v0, a, s));
  const bx = 24 + ((x - xs[0]) / (xs[1] - xs[0])) * 312;
  const zx = 24 + ((0 - xs[0]) / (xs[1] - xs[0])) * 312;
  const k = kind(v0, a, now);
  const reset = () => { t.current = 0; setRun(false); redraw(); };
  const toggle = () => { if (t.current >= T_MAX) t.current = 0; setRun(!run); };

  return (
    <Frame title={title} hint="Pilih jenis gerak, atur v₀ dan a, lalu jalankan: tiga grafik terisi sambil benda berjalan.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 60" role="img" aria-label={`Benda di posisi ${num(x)} meter`} className="h-auto w-full">
          <line x1="20" x2="340" y1="40" y2="40" stroke="#3b4326" strokeWidth="3" strokeLinecap="round" />
          <line x1={zx} x2={zx} y1="30" y2="50" stroke={MUTED} strokeWidth="2" />
          <text x={zx} y="58" fontSize="10" textAnchor="middle" fill={MUTED}>x = 0</text>
          <rect x={bx - 12} y="18" width="24" height="22" rx="4" fill={G} />
          <text x={bx} y="13" fontSize="10" textAnchor="middle" fill={INKTEXT} fontWeight="700">{num(x)} m</text>
        </svg>
        <Graph fn={(s) => pos(v0, a, s)} now={now} label="x (m) terhadap t" />
        <Graph fn={(s) => vel(v0, a, s)} now={now} label="v (m/s) terhadap t" shade />
        <Graph fn={() => a} now={now} label="a (m/s²) terhadap t" />
        <div className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <Readout label="Waktu (t)" value={`${num(now)} s`} />
          <Readout label="Posisi (x)" value={`${num(x)} m`} />
          <Readout label="Kecepatan (v)" value={`${num(v)} m/s`} />
          <Readout label="Percepatan (a)" value={`${num(a)} m/s²`} />
        </div>
        <Feedback tone={k === "balik" ? "good" : "info"}>{MESSAGE[k]}</Feedback>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-full bg-zinc-800 p-1" role="group" aria-label="Jenis gerak">
          <button type="button" className={simChip} aria-pressed={mode === "glb"} onClick={() => { setMode("glb"); reset(); }}>GLB</button>
          <button type="button" className={simChip} aria-pressed={mode === "glbb"} onClick={() => { setMode("glbb"); reset(); }}>GLBB</button>
        </div>
        {!still && <button type="button" className={simButton} onClick={toggle}>{run ? "Jeda" : now > 0 && now < T_MAX ? "Lanjut" : "Mulai"}</button>}
        <button type="button" className={simGhost} onClick={reset}>Ulang</button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-bold">Kecepatan awal (v₀): {num(v0)} m/s
          <input type="range" min={-10} max={10} step={1} value={v0} onChange={(e) => { setV0(+e.target.value); reset(); }} className={range} />
        </label>
        {mode === "glbb" && (
          <label className="grid gap-1 text-sm font-bold">Percepatan (a): {num(aIn)} m/s²
            <input type="range" min={-4} max={4} step={0.5} value={aIn} onChange={(e) => { setAIn(+e.target.value); reset(); }} className={range} />
          </label>
        )}
        <label className="grid gap-1 text-sm font-bold sm:col-span-2">Waktu (t): {num(now)} s
          <input type="range" min={0} max={T_MAX} step={0.1} value={now} onChange={(e) => { t.current = +e.target.value; setRun(false); redraw(); }} className={range} />
        </label>
      </div>
      <p className="mt-1 text-sm text-zinc-400">
        {mode === "glb"
          ? <>x = v₀ · t = {num(v0)} × {num(now)} = <strong className="text-current">{num(x)} m</strong></>
          : <>x = v₀t + ½at² = {num(v0)}·{num(now)} + ½·{num(a)}·{num(now)}² = <strong className="text-current">{num(x)} m</strong>; v = v₀ + at = <strong className="text-current">{num(v)} m/s</strong></>}
        <br />Luas di bawah kurva v-t (area hijau) = <strong className="text-current">{num(area(v0, a, now))} m</strong> = perpindahan.
      </p>
    </Frame>
  );
}
