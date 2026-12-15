/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useRef, useState } from "react";
import Frame, { G, reducedMotion, simChip } from "./Frame";
import { Readout, Slider, Status } from "./FisikaKit";
import { useFixedStep } from "./useFixedStep";
import { num } from "../../../lib/sim/angka";
import { current, energy, tau as tauOf, vAt } from "../../../lib/sim/rc";

const HOT = "#ff6b4a", COLD = "#7dd3fc";
const SPAN = 5; // grafik menampilkan 0..5τ
const RATE = 1 / 1.4; // τ per detik nyata: 5τ ≈ 7 detik

function fmtT(s: number) {
  return s >= 1 ? `${num(s, 2)} s` : `${num(s * 1000, s >= 0.01 ? 1 : 2)} ms`;
}
function fmtI(a: number) {
  const x = Math.abs(a);
  return x >= 1 ? `${num(a, 2)} A` : x >= 1e-3 ? `${num(a * 1e3, 2)} mA` : `${num(a * 1e6, 1)} µA`;
}

export default function KapasitorRC({ title }: { title: string }) {
  const [v, setV] = useState(9);
  const [r, setR] = useState(1000);
  const [cu, setCu] = useState(1000); // µF
  const [charging, setCharging] = useState(true);
  // Fase sekarang: mulai dari v0 pada saat t = 0 (satuan τ).
  const still = reducedMotion();
  const ph = useRef({ v0: 0, t: still ? SPAN : 0 });
  const cF = cu * 1e-6, ta = tauOf(r, cF);
  const target = charging ? v : 0;
  const redraw = useFixedStep(!still && ph.current.t < SPAN, 1 / 60, (dt) => { ph.current.t = Math.min(SPAN, ph.current.t + dt * RATE); return ph.current.t < SPAN; });

  const vcNow = vAt(ph.current.v0, target, ph.current.t * ta, ta);
  const iNow = current(vcNow, target, r);
  // Mulai fase baru dari tegangan sekarang (sebelum nilai komponen berubah).
  const rebase = () => { ph.current = { v0: vcNow, t: still ? SPAN : 0 }; };
  const change = (fn: () => void) => { rebase(); fn(); redraw(); };

  const W = 360, L = 44, RT = 346;
  const gx = (t: number) => L + (t / SPAN) * (RT - L);
  const curve = (f: (t: number) => number, y0: number, y1: number, lo: number, hi: number) =>
    Array.from({ length: 61 }, (_, k) => { const t = (k / 60) * SPAN; return `${k ? "L" : "M"}${gx(t).toFixed(1)} ${(y0 + ((f(t) - lo) / (hi - lo)) * (y1 - y0)).toFixed(1)}`; }).join("");
  const vf = (t: number) => vAt(ph.current.v0, target, t * ta, ta);
  const imax = v / r;
  const yv = (x: number) => 84 - (x / v) * 68;
  const yi = (x: number) => 168 - ((x + imax) / (2 * imax)) * 62;
  const tauV = vf(1);
  const pct = ph.current.v0 === target ? 100 : ((tauV - ph.current.v0) / (target - ph.current.v0)) * 100;
  const full = Math.abs(vcNow - target) < 0.01 * v;

  const sw = charging ? 30 : 70;
  const flowing = !full;
  const msg = full
    ? charging ? `Kapasitor penuh: ${num(vcNow)} V, arus berhenti; muatannya menyimpan ${num(energy(cF, vcNow) * 1000, 2)} mJ.` : "Kapasitor kosong: tegangan dan arus sudah nol."
    : charging
      ? `Mengisi: arus ${fmtI(iNow)} mengecil seiring tegangan C naik; setelah t = τ = ${fmtT(ta)} baru ${num(pct, 1)}% menuju ${num(v)} V.`
      : `Mengosongkan: C melepas muatan lewat R, tegangan turun ${num(vcNow)} V dan arus ${fmtI(iNow)} berbalik arah.`;

  return (
    <Frame title={title} hint="Pindahkan saklar untuk mengisi atau mengosongkan kapasitor lewat resistor; τ = RC menentukan seberapa cepat tegangannya berubah.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 110" role="img" aria-label={`Rangkaian baterai ${v} V, saklar, resistor ${r} ohm, kapasitor ${cu} mikrofarad`} className="h-auto w-full">
          <g stroke="#3b4326" strokeWidth="3" fill="none" strokeLinecap="round">
            <path d="M28 90H320M28 90V62M28 46V30H70M70 70V90M110 50H150M210 50H280V64M280 76V90" />
          </g>
          {flowing && <path d="M110 50H150M210 50H280V64" stroke={charging ? G : COLD} strokeWidth="3" fill="none" strokeDasharray="4 5" className="sim-flow" style={{ animationDirection: charging ? "normal" : "reverse" }} />}
          <path d="M18 62H38M24 46H32" stroke="#e8efd6" strokeWidth="3" strokeLinecap="round" />
          <text x="44" y="58" fontSize="11" fill="#e8efd6" fontWeight="700">{v} V</text>
          <circle cx="70" cy="30" r="3.5" fill="#e8efd6" /><circle cx="70" cy="70" r="3.5" fill="#e8efd6" /><circle cx="110" cy="50" r="3.5" fill="#e8efd6" />
          <path d={`M110 50L72 ${sw}`} stroke="#e8efd6" strokeWidth="3.5" strokeLinecap="round" className="sim-move" />
          <text x="76" y="22" fontSize="10" fill="#8a9171">isi</text>
          <text x="76" y="84" fontSize="10" fill="#8a9171">kosong</text>
          <path d="M150 50h8l4-9 8 18 8-18 8 18 8-18 4 9h12" fill="none" stroke="#e8efd6" strokeWidth="3" strokeLinejoin="round" />
          <text x="180" y="34" fontSize="11" textAnchor="middle" fill="#e8efd6" fontWeight="700">R = {r} Ω</text>
          <path d="M266 64H294M266 76H294" stroke="#e8efd6" strokeWidth="4" />
          <rect x="266" y="66" width="28" height="8" fill={G} opacity={Math.min(1, vcNow / v) * 0.85} />
          <text x="304" y="74" fontSize="11" fill="#e8efd6" fontWeight="700">{cu} µF</text>
        </svg>

        <svg viewBox={`0 0 ${W} 180`} role="img" aria-label={`Grafik tegangan kapasitor dan arus terhadap waktu, τ = ${fmtT(ta)}`} className="mt-2 h-auto w-full">
          <path d={`M${L} 16V84H${RT}M${L} 106V168H${RT}`} stroke="#8a9171" strokeWidth="1.5" fill="none" />
          <path d={`M${L} 137H${RT}`} stroke="#3b4326" strokeWidth="1" strokeDasharray="3 3" />
          <text x="4" y="30" fontSize="10" fill="#8a9171">Vc (V)</text>
          <text x="4" y="120" fontSize="10" fill="#8a9171">i</text>
          <text x={L - 4} y="28" fontSize="9" textAnchor="end" fill="#8a9171">{num(v, 0)}</text>
          <path d={`M${gx(1)} 14V168`} stroke={HOT} strokeWidth="1.5" strokeDasharray="4 3" />
          <text x={gx(1) + 4} y="104" fontSize="10" fill={HOT} fontWeight="700">t = τ</text>
          <path d={curve(vf, 84, 16, 0, v)} fill="none" stroke={G} strokeWidth="2.5" />
          <path d={curve((t) => current(vf(t), target, r), 168, 106, -imax, imax)} fill="none" stroke={COLD} strokeWidth="2.5" />
          <circle cx={gx(1)} cy={yv(tauV)} r="4" fill={HOT} />
          <text x={Math.min(gx(1) + 8, RT - 74)} y={yv(tauV) + (charging ? 14 : -8)} fontSize="10" fill={HOT} fontWeight="700">{num(pct, 1)}%</text>
          <circle cx={gx(ph.current.t)} cy={yv(vcNow)} r="5" fill={G} stroke="#12140d" strokeWidth="2" />
          <circle cx={gx(ph.current.t)} cy={yi(iNow)} r="5" fill={COLD} stroke="#12140d" strokeWidth="2" />
          {[0, 1, 2, 3, 4, 5].map((k) => <text key={k} x={gx(k)} y="179" fontSize="9" textAnchor="middle" fill="#8a9171">{k === 0 ? "0" : `${k}τ`}</text>)}
        </svg>

        <div className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <Readout label="Tegangan Vc" value={`${num(vcNow)} V`} />
          <Readout label="Arus i" value={fmtI(iNow)} />
          <Readout label="Konstanta τ = RC" value={fmtT(ta)} />
          <Readout label="Energi ½CV²" value={`${num(energy(cF, vcNow) * 1000, 2)} mJ`} />
        </div>
        <Status>{msg}</Status>
      </div>

      <div className="mt-4 flex flex-wrap gap-1" role="group" aria-label="Saklar">
        <button type="button" className={simChip} aria-pressed={charging} onClick={() => change(() => setCharging(true))}>Saklar: isi</button>
        <button type="button" className={simChip} aria-pressed={!charging} onClick={() => change(() => setCharging(false))}>Saklar: kosongkan</button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Slider label="Tegangan (V)" text={`${v} V`} value={v} min={1} max={12} step={1} onChange={(x) => change(() => setV(x))} />
        <Slider label="Hambatan (R)" text={`${r} Ω`} value={r} min={100} max={5000} step={100} onChange={(x) => change(() => setR(x))} />
        <Slider label="Kapasitansi (C)" text={`${cu} µF`} value={cu} min={100} max={4700} step={100} onChange={(x) => change(() => setCu(x))} />
      </div>
      <p className="mt-2 text-sm text-zinc-400">
        τ = RC = {r} × {num(cF, 4)} = <strong className="text-current">{fmtT(ta)}</strong>; V<sub>C</sub>(τ) = {charging ? "V(1 − e⁻¹)" : "V·e⁻¹"} = {num(tauV)} V; E = ½CV² = ½ × {num(cF, 4)} × {num(vcNow)}² = {num(energy(cF, vcNow) * 1000, 2)} mJ.
      </p>
    </Frame>
  );
}
