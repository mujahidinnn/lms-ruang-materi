/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useRef, useState } from "react";
import Frame, { G, reducedMotion, simButton, simChip, simGhost } from "./Frame";
import { Arrow, Feedback, HOT, INKTEXT, MUTED, Readout, range } from "./Parts";
import { useFixedStep } from "./useFixedStep";
import { advance, centripetal, force, freq, omega, point, release, speed, start, type Orbit } from "../../../lib/sim/melingkar";
import { num } from "../../../lib/sim/num-id";

const STEP = 1 / 60;
const PX = 60; // piksel per meter
const CX = 180, CY = 120;

export default function GerakMelingkar({ title }: { title: string }) {
  const [r, setR] = useState(1);
  const [T, setT] = useState(3);
  const [byFreq, setByFreq] = useState(false);
  const [m, setM] = useState(0.5);
  const s = useRef<Orbit>(start());
  const cut = useRef<{ x: number; y: number } | null>(null);
  const still = reducedMotion();
  const [out, setOut] = useState(false);
  const redraw = useFixedStep(!still && !out, STEP, (dt) => {
    s.current = advance(s.current, T, dt);
    const p = point(s.current, r);
    if (s.current.free && Math.hypot(p.x, p.y) * PX > 420) setOut(true);
  });
  const o = s.current;
  const p = point(o, r);
  const v = speed(r, T), as = centripetal(r, T);
  const sx = CX + p.x * PX, sy = CY - p.y * PX;
  const th = still && !o.free ? Math.PI / 4 : o.theta;
  const px = o.free ? sx : CX + r * PX * Math.cos(th), py = o.free ? sy : CY - r * PX * Math.sin(th);
  const tx = -Math.sin(th), ty = -Math.cos(th); // arah singgung (y layar terbalik)
  const ax = (CX - px), ay = (CY - py), al = Math.hypot(ax, ay) || 1;
  const aLen = Math.min(al - 6, 8 + 3 * as);

  const cutNow = () => {
    if (o.free) return;
    if (still) s.current = { ...o, theta: Math.PI / 4 };
    cut.current = { x: CX + r * PX * Math.cos(s.current.theta), y: CY - r * PX * Math.sin(s.current.theta) };
    s.current = release(s.current, r, T);
    if (still) s.current = advance(s.current, T, 0.5);
    redraw();
  };
  const reset = () => { s.current = start(); cut.current = null; setOut(false); redraw(); };
  const setFreq = (f: number) => setT(1 / f);

  const msg = o.free
    ? `Tali putus: tidak ada gaya sentripetal lagi, jadi benda lurus searah garis singgung dengan v = ${num(v)} m/s (hukum I Newton).`
    : as > 25 ? `Percepatan sentripetal ${num(as)} m/s² besar: tali harus sangat kuat menahan gaya ${num(force(m, r, T))} N.`
    : `Kecepatannya tetap ${num(v)} m/s tetapi arahnya terus berubah, jadi ada percepatan ${num(as)} m/s² menuju pusat.`;

  return (
    <Frame title={title} hint="Putar benda pada tali, ubah jari-jari dan periode, lalu putuskan tali untuk melihat arah lepasnya.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 240" role="img" aria-label={`Benda berputar jari-jari ${num(r)} meter, kecepatan ${num(v)} meter per detik`} className="h-auto w-full">
          <circle cx={CX} cy={CY} r={r * PX} fill="none" stroke="#3b4326" strokeWidth="2" strokeDasharray="4 5" />
          <circle cx={CX} cy={CY} r="4" fill={MUTED} />
          {!o.free && <line x1={CX} y1={CY} x2={px} y2={py} stroke={INKTEXT} strokeWidth="2" opacity="0.7" />}
          {cut.current && <line x1={cut.current.x} y1={cut.current.y} x2={sx} y2={sy} stroke={G} strokeWidth="2" strokeDasharray="5 4" />}
          <Arrow x1={px} y1={py} x2={px + tx * v * 5} y2={py + ty * v * 5} color={G} />
          {!o.free && <Arrow x1={px} y1={py} x2={px + (ax / al) * aLen} y2={py + (ay / al) * aLen} color={HOT} />}
          {!out && <circle cx={px} cy={py} r="9" fill="#e8efd6" stroke="#12140d" strokeWidth="2" />}
          <text x="8" y="14" fontSize="11" fill={G} fontWeight="700">v (tangensial)</text>
          <text x="8" y="28" fontSize="11" fill={HOT} fontWeight="700">a sentripetal (ke pusat)</text>
        </svg>
        <div className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <Readout label="Kecepatan (v)" value={`${num(v)} m/s`} />
          <Readout label="Kec. sudut (ω)" value={`${num(omega(T), 2)} rad/s`} />
          <Readout label="Perc. sentripetal" value={`${num(as)} m/s²`} />
          <Readout label={`Gaya sentripetal`} value={`${num(force(m, r, T))} N`} hot={as > 25} />
        </div>
        <Feedback tone={o.free ? "good" : as > 25 ? "hot" : "info"}>{msg}</Feedback>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className={simButton} onClick={cutNow} disabled={o.free}>Putus tali</button>
        <button type="button" className={simGhost} onClick={reset}>Ulang</button>
        <div className="inline-flex rounded-full bg-zinc-800 p-1" role="group" aria-label="Atur lewat">
          <button type="button" className={simChip} aria-pressed={!byFreq} onClick={() => setByFreq(false)}>Periode</button>
          <button type="button" className={simChip} aria-pressed={byFreq} onClick={() => setByFreq(true)}>Frekuensi</button>
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-bold">Jari-jari (r): {num(r)} m
          <input type="range" min={0.5} max={1.5} step={0.1} value={r} onChange={(e) => setR(+e.target.value)} className={range} />
        </label>
        {byFreq ? (
          <label className="grid gap-1 text-sm font-bold">Frekuensi (f): {num(freq(T), 2)} Hz
            <input type="range" min={0.2} max={1.5} step={0.05} value={Math.min(1.5, Math.max(0.2, freq(T)))} onChange={(e) => setFreq(+e.target.value)} className={range} />
          </label>
        ) : (
          <label className="grid gap-1 text-sm font-bold">Periode (T): {num(T)} s
            <input type="range" min={1} max={8} step={0.1} value={T} onChange={(e) => setT(+e.target.value)} className={range} />
          </label>
        )}
        <label className="grid gap-1 text-sm font-bold">Massa (m): {num(m)} kg
          <input type="range" min={0.1} max={2} step={0.1} value={m} onChange={(e) => setM(+e.target.value)} className={range} />
        </label>
      </div>
      <p className="mt-1 text-sm text-zinc-400">
        v = 2πr/T = 2π × {num(r)} / {num(T)} = <strong className="text-current">{num(v)} m/s</strong>; aₛ = v²/r = {num(v)}² / {num(r)} = <strong className="text-current">{num(as)} m/s²</strong>; Fₛ = m·aₛ = {num(m)} × {num(as)} = <strong className="text-current">{num(force(m, r, T))} N</strong>
      </p>
    </Frame>
  );
}
