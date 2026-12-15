/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useRef, useState } from "react";
import Frame, { G, reducedMotion, simButton, simChip, simGhost } from "./Frame";
import { Feedback, HOT, INKTEXT, MUTED, Readout, range } from "./Parts";
import { useFixedStep } from "./useFixedStep";
import { num } from "../../../lib/sim/angka";
import { C_AIR, C_ES, C_UAP, L_LEBUR, L_UAP, LOGAM, TAU, kalor, kalorTotal, pemanasan, suhuCampuran, suhuWaktu, type Fase } from "../../../lib/sim/kalor";

const STEP = 1 / 30;
const BLUE = "#7dd3fc";
const FASE: Record<Fase, string> = { es: "es memanas", melebur: "es melebur (0 °C)", air: "air memanas", mendidih: "air mendidih (100 °C)", uap: "uap memanas" };
const kj = (j: number) => `${num(j / 1000, 1)} kJ`;

function Slider({ label, v, min, max, step, set }: { label: string; v: number; min: number; max: number; step: number; set: (x: number) => void }) {
  return (
    <label className="grid gap-1 text-sm font-bold">{label}
      <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => set(+e.target.value)} className={range} />
    </label>
  );
}

export default function Kalorimeter({ title }: { title: string }) {
  const [mode, setMode] = useState<"campur" | "panas">("campur");
  const [lg, setLg] = useState(1);
  const [mL, setML] = useState(0.2), [TL, setTL] = useState(100), [mA, setMA] = useState(0.5), [TA, setTA] = useState(20);
  const [mW, setMW] = useState(0.2), [P, setP] = useState(1000);
  const [jalan, setJalan] = useState(true);
  const prog = useRef(0);
  const still = reducedMotion();
  const reset = () => { prog.current = 0; setJalan(true); };
  const campur = mode === "campur";
  const A = { m: mL, c: LOGAM[lg].c, T: TL }, B = { m: mA, c: C_AIR, T: TA };
  const T0 = -20, qTot = kalorTotal(mW, T0, 120);
  const dur = campur ? 5 * TAU : 14; // detik layar
  useFixedStep(jalan && !still, STEP, () => { prog.current = Math.min(dur, prog.current + STEP * (campur ? 1 : 1)); if (prog.current >= dur) { setJalan(false); return false; } });
  const done = still || prog.current >= dur;
  const tt = done ? dur : prog.current;

  const W = 322, X0 = 30;
  let body;
  if (campur) {
    const now = suhuWaktu(A, B, tt), Tf = now.tf;
    const lo = Math.min(TA, TL) - 5, hi = Math.max(TA, TL) + 5;
    const X = (t: number) => X0 + (t / dur) * W, Y = (T: number) => 140 - ((T - lo) / (hi - lo)) * 126;
    const path = (k: "a" | "b") => Array.from({ length: 51 }, (_, i) => { const t = (i / 50) * Math.min(tt, dur); return `${i ? "L" : "M"}${X(t).toFixed(1)} ${Y(suhuWaktu(A, B, t)[k]).toFixed(1)}`; }).join("");
    const qL = kalor(mL, A.c, TL - Tf), qA = kalor(mA, C_AIR, Tf - TA);
    const heat = (T: number) => (T - 0) / 100;
    body = (
      <>
        <svg viewBox="0 0 360 120" role="img" aria-label={`Logam ${num(now.a, 1)} derajat dalam air ${num(now.b, 1)} derajat`} className="h-auto w-full">
          <rect x="100" y="30" width="160" height="80" rx="8" fill="#1d2213" stroke="#8b8d81" strokeWidth="3" />
          <rect x="103" y="55" width="154" height="52" rx="5" fill={BLUE} opacity={0.25 + 0.35 * Math.min(1, heat(now.b))} />
          <rect x="150" y="62" width="60" height="38" rx="6" fill={HOT} opacity={0.35 + 0.65 * Math.min(1, heat(now.a))} stroke={INKTEXT} strokeWidth="2" />
          <text x="180" y="86" fontSize="11" textAnchor="middle" fill="#12140d" fontWeight="800">{LOGAM[lg].nama}</text>
          <text x="180" y="24" fontSize="11" textAnchor="middle" fill={INKTEXT}>kalorimeter</text>
          <text x="12" y="84" fontSize="12" fill={HOT} fontWeight="800">{num(now.a, 1)} °C</text>
          <text x="348" y="84" fontSize="12" textAnchor="end" fill={BLUE} fontWeight="800">{num(now.b, 1)} °C</text>
        </svg>
        <svg viewBox="0 0 360 160" role="img" aria-label="Grafik suhu terhadap waktu, dua kurva bertemu di suhu campuran" className="mt-2 h-auto w-full">
          <path d="M30 8V140H350" fill="none" stroke="#3b4326" strokeWidth="2" />
          <path d={`M30 ${Y(Tf)}H350`} stroke={G} strokeDasharray="4 4" strokeWidth="1.5" />
          <text x="348" y={Y(Tf) - 4} fontSize="10" textAnchor="end" fill={G}>T = {num(Tf, 1)} °C</text>
          <text x="26" y="14" fontSize="10" textAnchor="end" fill={MUTED}>{num(hi, 0)}</text>
          <text x="26" y="140" fontSize="10" textAnchor="end" fill={MUTED}>{num(lo, 0)}</text>
          <text x="350" y="156" fontSize="9" textAnchor="end" fill={MUTED}>waktu (dipercepat)</text>
          <path d={path("a")} fill="none" stroke={HOT} strokeWidth="2.5" />
          <path d={path("b")} fill="none" stroke={BLUE} strokeWidth="2.5" />
        </svg>
        <div className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <Readout label="Suhu akhir" value={`${num(Tf, 2)} °C`} />
          <Readout label="Q dilepas logam" value={kj(qL)} />
          <Readout label="Q diterima air" value={kj(qA)} />
          <Readout label="Suhu sekarang" value={`${num(now.a, 1)} / ${num(now.b, 1)} °C`} />
        </div>
        <Feedback tone={done ? "good" : "info"}>
          {done ? `Setimbang di ${num(Tf, 2)} °C: kalor yang dilepas logam (${kj(qL)}) sama dengan yang diterima air (${kj(qA)}), asas Black.` : `Logam melepas kalor, air menerima; kedua suhu mendekat ke ${num(Tf, 2)} °C.`}
        </Feedback>
      </>
    );
  } else {
    const q = (tt / dur) * qTot, now = pemanasan(mW, T0, q);
    const X = (qq: number) => X0 + (qq / qTot) * W, Y = (T: number) => 140 - ((T - T0) / (120 - T0)) * 126;
    const pts = [0, mW * C_ES * 20, mW * (C_ES * 20 + L_LEBUR), mW * (C_ES * 20 + L_LEBUR + C_AIR * 100), mW * (C_ES * 20 + L_LEBUR + C_AIR * 100 + L_UAP), qTot];
    const Ts = [T0, 0, 0, 100, 100, 120];
    const full = pts.map((qq, i) => `${i ? "L" : "M"}${X(qq).toFixed(1)} ${Y(Ts[i]).toFixed(1)}`).join("");
    const live = Array.from({ length: 81 }, (_, i) => { const qq = (i / 80) * q; return `${i ? "L" : "M"}${X(qq).toFixed(1)} ${Y(pemanasan(mW, T0, qq).T).toFixed(1)}`; }).join("");
    body = (
      <>
        <svg viewBox="0 0 360 160" role="img" aria-label={`Grafik pemanasan: ${FASE[now.fase]} pada ${num(now.T, 1)} derajat`} className="h-auto w-full">
          <path d="M30 8V140H350" fill="none" stroke="#3b4326" strokeWidth="2" />
          <path d={`M30 ${Y(0)}H350M30 ${Y(100)}H350`} stroke="#3b4326" strokeDasharray="3 4" />
          <text x="26" y={Y(0) + 4} fontSize="10" textAnchor="end" fill={MUTED}>0</text>
          <text x="26" y={Y(100) + 4} fontSize="10" textAnchor="end" fill={MUTED}>100</text>
          <text x="350" y="156" fontSize="9" textAnchor="end" fill={MUTED}>kalor Q (kJ), total {num(qTot / 1000, 0)}</text>
          <path d={full} fill="none" stroke="#3b4326" strokeWidth="2" />
          <path d={live} fill="none" stroke={now.fase === "melebur" || now.fase === "mendidih" ? HOT : BLUE} strokeWidth="3" strokeLinejoin="round" />
          <circle cx={X(q)} cy={Y(now.T)} r="5" fill={G} stroke={INKTEXT} strokeWidth="2" />
          <text x="60" y={Y(0) - 6} fontSize="10" fill={MUTED}>es</text><text x={X(pts[2]) + 8} y={Y(0) - 6} fontSize="10" fill={MUTED}>air</text><text x={X(pts[4]) + 6} y={Y(100) - 6} fontSize="10" fill={MUTED}>uap</text>
        </svg>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Suhu" value={`${num(now.T, 1)} °C`} />
          <Readout label="Kalor masuk" value={kj(q)} />
          <Readout label="Waktu (daya tetap)" value={`${num(q / P, 0)} s`} />
        </div>
        <Feedback tone={now.fase === "melebur" || now.fase === "mendidih" ? "hot" : "info"}>
          {now.fase === "melebur" || now.fase === "mendidih" ? `Suhu tertahan di ${num(now.T, 0)} °C: kalor dipakai mengubah wujud (${kj(now.fase === "melebur" ? mW * L_LEBUR : mW * L_UAP)}), bukan menaikkan suhu.` : `Fase ${FASE[now.fase]}: ${num(now.T, 1)} °C, kalor ${kj(q)} sudah masuk.`}
        </Feedback>
      </>
    );
  }

  return (
    <Frame title={title} hint="Celupkan logam panas ke air dalam kalorimeter, atau panaskan es sampai jadi uap: kalor selalu berpindah sampai setimbang atau ubah wujud.">
      <div className="sim-stage p-3 sm:p-4">{body}</div>

      <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="Mode">
        <button type="button" aria-pressed={campur} onClick={() => { setMode("campur"); reset(); }} className={`${simChip} bg-zinc-800`}>Campur logam + air</button>
        <button type="button" aria-pressed={!campur} onClick={() => { setMode("panas"); reset(); }} className={`${simChip} bg-zinc-800`}>Pemanasan es ke uap</button>
      </div>
      {campur ? (
        <>
          <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Jenis logam">
            {LOGAM.map((l, i) => <button key={l.id} type="button" aria-pressed={i === lg} onClick={() => { setLg(i); reset(); }} className={`${simChip} bg-zinc-800`}>{l.nama} {l.c}</button>)}
          </div>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <Slider label={`Massa logam: ${num(mL, 2)} kg`} v={mL} min={0.05} max={1} step={0.05} set={(x) => { setML(x); reset(); }} />
            <Slider label={`Suhu awal logam: ${TL} °C`} v={TL} min={50} max={200} step={5} set={(x) => { setTL(x); reset(); }} />
            <Slider label={`Massa air: ${num(mA, 2)} kg`} v={mA} min={0.1} max={1} step={0.05} set={(x) => { setMA(x); reset(); }} />
            <Slider label={`Suhu awal air: ${TA} °C`} v={TA} min={0} max={40} step={1} set={(x) => { setTA(x); reset(); }} />
          </div>
          <p className="mt-2 text-sm text-zinc-400">T = (m₁c₁T₁ + m₂c₂T₂)/(m₁c₁ + m₂c₂) = ({num(mL, 2)}×{LOGAM[lg].c}×{TL} + {num(mA, 2)}×{C_AIR}×{TA}) / ({num(mL, 2)}×{LOGAM[lg].c} + {num(mA, 2)}×{C_AIR}) = <strong className="text-current">{num(suhuCampuran(A, B), 2)} °C</strong>; Q = m c ΔT</p>
        </>
      ) : (
        <>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <Slider label={`Massa es: ${num(mW, 2)} kg (mulai −20 °C)`} v={mW} min={0.05} max={1} step={0.05} set={(x) => { setMW(x); reset(); }} />
            <Slider label={`Daya pemanas: ${P} W`} v={P} min={200} max={3000} step={100} set={(x) => setP(x)} />
          </div>
          <p className="mt-2 text-sm text-zinc-400">Q = m·c·ΔT atau m·L: lebur {num(mW, 2)}×{L_LEBUR / 1000} = {kj(mW * L_LEBUR)}; uap {num(mW, 2)}×{L_UAP / 1000} = {kj(mW * L_UAP)}; c es {C_ES}, air {C_AIR}, uap {C_UAP} J/kg·K.</p>
        </>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={simButton} onClick={() => (done ? reset() : setJalan(!jalan))}>{done ? "Ulangi" : jalan ? "Jeda" : "Lanjut"}</button>
        <button type="button" className={simGhost} onClick={reset}>Mulai dari awal</button>
      </div>
    </Frame>
  );
}
