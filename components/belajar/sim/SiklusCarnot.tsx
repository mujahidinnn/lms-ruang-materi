/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useRef, useState } from "react";
import Frame, { G, reducedMotion, simChip, simGhost } from "./Frame";
import { Readout, Slider, Status } from "./FisikaKit";
import { useFixedStep } from "./useFixedStep";
import { num } from "../../../lib/sim/angka";
import { GAMMA, VA, cycle, path, stateAt } from "../../../lib/sim/carnot";

const HOT = "#ff6b4a", COLD = "#7dd3fc";
const LEG = ["A → B  isotermal (memuai, menyerap Qh)", "B → C  adiabatik (memuai, mendingin)", "C → D  isotermal (dimampatkan, melepas Qc)", "D → A  adiabatik (dimampatkan, memanas)"];
const NAMA = ["A", "B", "C", "D"];
const joule = (x: number) => num(x, 0);

export default function SiklusCarnot({ title }: { title: string }) {
  const [th, setTh] = useState(600);
  const [tc, setTc] = useState(300);
  const [gas, setGas] = useState<"mono" | "di">("mono");
  const [play, setPlay] = useState(false);
  const pos = useRef(0);
  const still = reducedMotion();
  const redraw = useFixedStep(play && !still, 1 / 60, (dt) => { pos.current = (pos.current + dt * 0.3) % 4; });

  const c = cycle(th, tc, GAMMA[gas]);
  const pts = path(c, 50);
  const cur = stateAt(c, pos.current);
  const vmax = c.vc * 1.08, pmax = stateAt(c, 0).p * 1.08;
  const X = (v: number) => 44 + (v / vmax) * 304, Y = (p: number) => 176 - (p / pmax) * 160;
  const d = pts.map((q, i) => `${i ? "L" : "M"}${X(q.v).toFixed(1)} ${Y(q.p).toFixed(1)}`).join("");
  const corners = [0, 1, 2, 3].map((k) => stateAt(c, k));
  const heat = cur.leg === 0 ? "in" : cur.leg === 2 ? "out" : null;
  const px = 22 + (cur.v / vmax) * 250; // posisi piston

  const setHot = (v: number) => { setTh(v); if (tc > v - 50) setTc(v - 50); };
  const leg = cur.leg;
  const msg = `${LEG[leg]}: T = ${num(cur.t, 0)} K, P = ${num(cur.p / 1000, 0)} kPa, V = ${num(cur.v * 1000, 1)} L.`;

  return (
    <Frame title={title} hint="Atur suhu tandon panas dan dingin lalu putar siklusnya: luas lingkaran di diagram P-V adalah kerja yang dihasilkan mesin.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 200" role="img" aria-label={`Diagram P-V siklus Carnot, efisiensi ${num(c.eta * 100, 1)} persen`} className="h-auto w-full">
          <path d="M44 12V176H352" stroke="#8a9171" strokeWidth="1.5" fill="none" />
          <text x="348" y="192" fontSize="10" textAnchor="end" fill="#8a9171">V (L)</text>
          <text x="48" y="12" fontSize="10" fill="#8a9171">P (kPa)</text>
          <path d={`${d}Z`} fill={G} opacity="0.16" />
          <path d={d} fill="none" stroke={G} strokeWidth="2.5" strokeLinejoin="round" />
          {corners.map((q, k) => (
            <g key={k}>
              <circle cx={X(q.v)} cy={Y(q.p)} r="3" fill="#e8efd6" />
              <text x={X(q.v) + (k === 0 || k === 3 ? -9 : 7)} y={Y(q.p) + (k === 0 || k === 1 ? -6 : 14)} fontSize="11" fontWeight="700" fill="#e8efd6">{NAMA[k]}</text>
            </g>
          ))}
          <text x={X((corners[0].v + corners[2].v) / 2)} y={Y((corners[0].p + corners[2].p) / 2) + 4} fontSize="11" textAnchor="middle" fill={G} fontWeight="700">luas = W</text>
          <circle cx={X(cur.v)} cy={Y(cur.p)} r="6.5" fill={cur.leg % 2 ? "#e8efd6" : cur.leg === 0 ? HOT : COLD} stroke="#12140d" strokeWidth="2" />
        </svg>

        <svg viewBox="0 0 360 96" role="img" aria-label="Silinder bergas dengan piston" className="mt-1 h-auto w-full">
          <rect x="20" y="30" width="290" height="40" fill="none" stroke="#e8efd6" strokeWidth="3" />
          <rect x="22" y="32" width={px - 22} height="36" fill={G} opacity={0.12 + 0.3 * Math.min(1, cur.t / th)} />
          <rect x={px} y="26" width="8" height="48" fill="#e8efd6" />
          <path d={`M${px + 8} 50H${px + 40}`} stroke="#e8efd6" strokeWidth="4" strokeLinecap="round" />
          <text x="26" y="52" fontSize="11" fill="#e8efd6" fontWeight="700">gas {num(cur.t, 0)} K</text>
          <rect x="60" y="76" width="100" height="16" rx="4" fill={HOT} opacity={heat === "in" ? 1 : 0.3} />
          <text x="110" y="88" fontSize="10" textAnchor="middle" fill="#12140d" fontWeight="700">Th {th} K</text>
          <rect x="180" y="76" width="100" height="16" rx="4" fill={COLD} opacity={heat === "out" ? 1 : 0.3} />
          <text x="230" y="88" fontSize="10" textAnchor="middle" fill="#12140d" fontWeight="700">Tc {tc} K</text>
          {heat === "in" && <text x="110" y="22" fontSize="11" textAnchor="middle" fill={HOT} fontWeight="700" className="sim-blink">↑ Qh masuk</text>}
          {heat === "out" && <text x="230" y="22" fontSize="11" textAnchor="middle" fill={COLD} fontWeight="700" className="sim-blink">↓ Qc keluar</text>}
        </svg>

        <div className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <Readout label="Efisiensi η" value={`${num(c.eta * 100, 1)}%`} />
          <Readout label="Kalor masuk Qh" value={`${joule(c.qh)} J`} />
          <Readout label="Kalor buang Qc" value={`${joule(c.qc)} J`} />
          <Readout label="Kerja W" value={`${joule(c.w)} J`} />
        </div>
        <Status>{msg}</Status>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Slider label="Suhu panas (Th)" text={`${th} K`} value={th} min={400} max={900} step={10} onChange={setHot} />
        <Slider label="Suhu dingin (Tc)" text={`${tc} K`} value={tc} min={250} max={Math.min(450, th - 50)} step={10} onChange={setTc} />
        <Slider label="Posisi siklus" text={`${NAMA[leg]} (${num(pos.current % 4, 2)})`} value={pos.current} min={0} max={3.99} step={0.01} onChange={(v) => { pos.current = v; setPlay(false); redraw(); }} />
        <div className="flex flex-wrap items-end gap-2">
          <button type="button" className={simChip} aria-pressed={gas === "mono"} onClick={() => setGas("mono")}>Monoatomik γ = 5/3</button>
          <button type="button" className={simChip} aria-pressed={gas === "di"} onClick={() => setGas("di")}>Diatomik γ = 7/5</button>
          <button type="button" className={simGhost} disabled={still} onClick={() => setPlay((p) => !p)}>{play ? "Jeda" : "Putar"}</button>
        </div>
      </div>
      <p className="mt-2 text-sm text-zinc-400">
        η = 1 − Tc/Th = 1 − {tc}/{th} = <strong className="text-current">{num(c.eta * 100, 1)}%</strong>; Qh = nRTh ln(V<sub>B</sub>/V<sub>A</sub>) = 1 × 8,314 × {th} × ln 2 = {joule(c.qh)} J; W = Qh − Qc = {joule(c.qh)} − {joule(c.qc)} = <strong className="text-current">{joule(c.w)} J</strong>. Gas 1 mol, V<sub>A</sub> = {num(VA * 1000, 0)} L.
      </p>
    </Frame>
  );
}
