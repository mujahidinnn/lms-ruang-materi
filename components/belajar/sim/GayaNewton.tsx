/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useRef, useState } from "react";
import Frame, { G, reducedMotion, simChip, simGhost } from "./Frame";
import { Arrow, Feedback, HOT, INKTEXT, MUTED, Readout, range } from "./Parts";
import { useFixedStep } from "./useFixedStep";
import { SURFACES, forces, step, type Body, type Surface } from "../../../lib/sim/newton";
import { num } from "../../../lib/sim/num-id";

const STEP = 1 / 60;
const PX = 40; // piksel per meter untuk lantai bergerak
const CX = 180, CY = 100;

export default function GayaNewton({ title }: { title: string }) {
  const [m, setM] = useState(10);
  const [F, setF] = useState(40);
  const [surf, setSurf] = useState<Surface>("kayu");
  const b = useRef<Body>({ x: 0, v: 0 });
  const still = reducedMotion();
  const redraw = useFixedStep(!still, STEP, (dt) => {
    b.current = step(b.current, m, F, surf, dt);
  });
  const { x, v } = b.current;
  const q = forces(m, F, surf, v);
  const side = 36 + m * 1.2, floor = CY + side / 2;
  const ref = Math.max(q.w, F, 1);
  const len = (val: number) => (val / ref) * 70;
  const up = len(q.N), down = len(q.w), right = len(F), left = len(q.f);
  const off = (((-x * PX) % 30) + 30) % 30;

  const msg = !q.moving
    ? F === 0 ? "Tidak ada gaya dorong: balok diam, gesekan statis juga nol."
    : `Balok diam: gesekan statis f = F = ${num(F, 0)} N masih di bawah batas ${num(q.fsMax)} N, jadi resultan gaya nol.`
    : v > 0 && F < q.fk ? `Melambat: F (${num(F, 0)} N) lebih kecil dari gesekan kinetis ${num(q.fk)} N, a = ${num(q.a, 2)} m/s².`
    : `Bergerak: F (${num(F, 0)} N) melewati batas ${num(q.fsMax)} N, lalu gesekan turun ke ${num(q.fk)} N dan a = ${num(q.a, 2)} m/s².`;
  const reset = () => { b.current = { x: 0, v: 0 }; redraw(); };
  const tone = q.moving && F >= q.fk ? "good" : "info";

  return (
    <Frame title={title} hint="Dorong balok dan lihat diagram gaya: ia baru bergerak setelah F melewati gesekan statis maksimum.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 200" role="img" aria-label={`Diagram benda bebas balok ${m} kg: w ${num(q.w, 0)} N, N ${num(q.N, 0)} N, F ${num(F, 0)} N, gesekan ${num(q.f, 1)} N`} className="h-auto w-full">
          <rect x="0" y={floor} width="360" height={200 - floor} fill="#1d2213" />
          <line x1="0" x2="360" y1={floor} y2={floor} stroke="#3b4326" strokeWidth="3" />
          {Array.from({ length: 13 }, (_, i) => <line key={i} x1={i * 30 - off} x2={i * 30 - off - 8} y1={floor + 6} y2={floor + 14} stroke="#3b4326" strokeWidth="2" strokeLinecap="round" />)}
          <rect x={CX - side / 2} y={CY - side / 2} width={side} height={side} rx="5" fill="#2a2f1c" stroke={INKTEXT} strokeWidth="2" />
          <text x={CX} y={CY + 4} fontSize="11" textAnchor="middle" fill={INKTEXT} fontWeight="700">{m} kg</text>
          {up > 0 && <Arrow x1={CX} y1={CY} x2={CX} y2={CY - up} color={G} />}
          {down > 0 && <Arrow x1={CX} y1={CY} x2={CX} y2={CY + down} color={INKTEXT} />}
          {right > 0 && <Arrow x1={CX} y1={CY} x2={CX + right} y2={CY} color={HOT} />}
          {left > 0.5 && <Arrow x1={CX} y1={CY} x2={CX - left} y2={CY} color="#ffb84a" />}
          <text x={CX + 8} y={Math.min(CY - up, CY - side / 2) - 5} fontSize="11" fill={G} fontWeight="700">N = {num(q.N, 0)} N</text>
          <text x={CX + 8} y={Math.min(CY + down + 12, 194)} fontSize="11" fill={INKTEXT} fontWeight="700">w = {num(q.w, 0)} N</text>
          {right > 0 && <text x={Math.min(CX + Math.max(right, side / 2) - 2, 358)} y={CY - 8} fontSize="11" textAnchor="end" fill={HOT} fontWeight="700">F = {num(F, 0)} N</text>}
          {left > 0.5 && <text x={Math.max(CX - Math.max(left, side / 2) + 2, 2)} y={CY + 18} fontSize="11" fill="#ffb84a" fontWeight="700">f = {num(q.f, 1)} N</text>}
          <text x="8" y="14" fontSize="10" fill={MUTED}>panjang panah sebanding dengan besar gaya</text>
        </svg>
        <div className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <Readout label="Gesek statis maks." value={`${num(q.fsMax)} N`} />
          <Readout label="Gesek kinetis" value={`${num(q.fk)} N`} />
          <Readout label="Percepatan (a)" value={`${num(q.a, 2)} m/s²`} />
          <Readout label="Kecepatan (v)" value={`${num(v, 2)} m/s`} hot={v > 0 && F < q.fk} />
        </div>
        <Feedback tone={tone}>{msg}</Feedback>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-full bg-zinc-800 p-1" role="group" aria-label="Permukaan">
          {(Object.keys(SURFACES) as Surface[]).map((k) => (
            <button key={k} type="button" className={simChip} aria-pressed={surf === k} onClick={() => { setSurf(k); reset(); }}>{SURFACES[k].label}</button>
          ))}
        </div>
        <button type="button" className={simGhost} onClick={reset}>Ulang</button>
        <p className="text-sm text-zinc-400">μs = {num(SURFACES[surf].mus, 2)}, μk = {num(SURFACES[surf].muk, 2)}</p>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-bold">Massa (m): {m} kg
          <input type="range" min={1} max={20} step={1} value={m} onChange={(e) => { setM(+e.target.value); reset(); }} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Gaya dorong (F): {F} N
          <input type="range" min={0} max={200} step={1} value={F} onChange={(e) => { setF(+e.target.value); if (still) reset(); }} className={range} />
        </label>
      </div>
      <p className="mt-1 text-sm text-zinc-400">
        N = m·g = {m} × 9,8 = {num(q.N)} N; fs maks = μs·N = <strong className="text-current">{num(q.fsMax)} N</strong>; a = (F − fk)/m = ({num(F, 0)} − {num(q.fk)}) / {m} = <strong className="text-current">{num(q.moving ? q.a : 0, 2)} m/s²</strong>
      </p>
    </Frame>
  );
}
