/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useRef, useState } from "react";
import Frame, { reducedMotion, simChip } from "./Frame";
import { Readout, Slider, Status } from "./FisikaKit";
import { useFixedStep } from "./useFixedStep";
import { num } from "../../../lib/sim/angka";
import { lineLoss, trafo, wave } from "../../../lib/sim/transformator";

const HOT = "#ff6b4a", COLD = "#7dd3fc", R_LINE = 5;
const watt = (x: number) => (x >= 1000 ? `${num(x / 1000, 2)} kW` : x >= 10 ? `${num(x, 1)} W` : `${num(x, 2)} W`);
const amp = (x: number) => (x >= 1 ? `${num(x, 2)} A` : `${num(x * 1000, 0)} mA`);

function Coil({ x, n, color }: { x: number; n: number; color: string }) {
  const loops = 2 + Math.round(n / 100);
  const gap = 70 / loops;
  return (
    <g fill="none" stroke={color} strokeWidth="3">
      {Array.from({ length: loops }, (_, k) => <ellipse key={k} cx={x} cy={46 + gap * (k + 0.5)} rx="19" ry={Math.min(5, gap * 0.45)} />)}
    </g>
  );
}

export default function Transformator({ title }: { title: string }) {
  const [vp, setVp] = useState(220);
  const [np, setNp] = useState(500);
  const [ns, setNs] = useState(100);
  const [r, setR] = useState(100);
  const [eff, setEff] = useState(1);
  const still = reducedMotion();
  const clock = useRef(0);
  useFixedStep(!still, 1 / 60, (dt) => { clock.current = (clock.current + dt * 0.01) % 0.02; });

  const t = trafo(vp, np, ns, r, eff);
  const peakP = Math.SQRT2 * vp, peakS = Math.SQRT2 * t.vs, ymax = Math.max(peakP, peakS);
  const panel = (x0: number, v: number) =>
    Array.from({ length: 81 }, (_, k) => {
      const tt = (k / 80) * 0.04;
      return `${k ? "L" : "M"}${(x0 + (k / 80) * 160).toFixed(1)} ${(58 - (wave(v, tt + clock.current) / ymax) * 42).toFixed(1)}`;
    }).join("");
  const lossDirect = lineLoss(t.pout, vp, R_LINE), lossHigh = lineLoss(t.pout, t.vs, R_LINE);
  const up = t.kind === "step-up";
  const msg = t.kind === "isolasi"
    ? `Lilitan sama: tegangan dan arus tidak berubah (${num(vp, 0)} V), hanya terpisah secara listrik.`
    : `${up ? "Step-up" : "Step-down"}: Ns/Np = ${num(ns / np, 2)} sehingga tegangan ${up ? "naik" : "turun"} jadi ${num(t.vs, 1)} V dan arus ${up ? "turun" : "naik"} jadi ${amp(t.is)}.${eff < 1 ? ` Rugi ${watt(t.loss)} berubah jadi panas.` : ""}`;

  return (
    <Frame title={title} hint="Ubah jumlah lilitan dan tegangan masuk: tegangan sekunder mengikuti perbandingan lilitan, sedangkan daya tetap dijaga.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 160" role="img" aria-label={`Transformator ${t.kind}: ${np} lilitan primer, ${ns} lilitan sekunder, tegangan ${num(vp, 0)} V menjadi ${num(t.vs, 1)} V`} className="h-auto w-full">
          <path fillRule="evenodd" d="M110 20H250V140H110ZM134 44V116H226V44Z" fill="#2a2c25" stroke="#8a9171" strokeWidth="2" />
          <Coil x={122} n={np} color={HOT} />
          <Coil x={238} n={ns} color={COLD} />
          <path d="M103 48H72V112H103M257 48H320V66M320 110V112H257" fill="none" stroke="#3b4326" strokeWidth="3" />
          <circle cx="48" cy="80" r="22" fill="#12140d" stroke="#e8efd6" strokeWidth="3" />
          <path d="M36 80c4-12 8-12 12 0s8 12 12 0" fill="none" stroke={HOT} strokeWidth="2.5" />
          <path d="M70 80H72" stroke="#3b4326" strokeWidth="3" />
          <text x="48" y="116" fontSize="11" textAnchor="middle" fill={HOT} fontWeight="700">{num(vp, 0)} V</text>
          <text x="122" y="14" fontSize="11" textAnchor="middle" fill={HOT} fontWeight="700">Np = {np}</text>
          <text x="238" y="14" fontSize="11" textAnchor="middle" fill={COLD} fontWeight="700">Ns = {ns}</text>
          <path d="M320 66v6l-8 4 16 8-16 8 16 8-8 4v6" fill="none" stroke="#e8efd6" strokeWidth="3" strokeLinejoin="round" />
          <text x="320" y="130" fontSize="11" textAnchor="middle" fill={COLD} fontWeight="700">{num(t.vs, 1)} V</text>
          <text x="320" y="146" fontSize="10" textAnchor="middle" fill="#8a9171">R = {r} Ω</text>
        </svg>

        <svg viewBox="0 0 360 130" role="img" aria-label="Gelombang tegangan primer dan sekunder, skala sama" className="mt-1 h-auto w-full">
          {[[8, vp, HOT, "Primer", peakP], [192, t.vs, COLD, "Sekunder", peakS]].map(([x0, v, c, name, pk]) => (
            <g key={name as string}>
              <path d={`M${x0} 58H${(x0 as number) + 160}M${x0} 12V104`} stroke="#3b4326" strokeWidth="1.2" />
              <path d={panel(x0 as number, v as number)} fill="none" stroke={c as string} strokeWidth="2.5" strokeLinejoin="round" />
              <text x={(x0 as number) + 80} y="120" fontSize="10" textAnchor="middle" fill={c as string} fontWeight="700">{name as string}: maks {num(pk as number, 0)} V</text>
            </g>
          ))}
        </svg>

        <div className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <Readout label="Tegangan Vs" value={`${num(t.vs, 1)} V`} />
          <Readout label="Arus Ip → Is" value={`${amp(t.ip)} → ${amp(t.is)}`} />
          <Readout label="Daya masuk" value={watt(t.pin)} />
          <Readout label="Daya keluar" value={watt(t.pout)} hot={eff < 1} />
        </div>
        <Status>{msg}</Status>
      </div>

      <div className="mt-4 flex flex-wrap gap-1" role="group" aria-label="Efisiensi">
        <button type="button" className={simChip} aria-pressed={eff === 1} onClick={() => setEff(1)}>Ideal 100%</button>
        <button type="button" className={simChip} aria-pressed={eff === 0.9} onClick={() => setEff(0.9)}>Efisiensi 90%</button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Tegangan masuk V₁ (AC)" text={`${vp} V`} value={vp} min={10} max={240} step={10} onChange={setVp} />
        <Slider label="Beban R" text={`${r} Ω`} value={r} min={10} max={1000} step={10} onChange={setR} />
        <Slider label="Lilitan primer N₁" text={`${np}`} value={np} min={100} max={1000} step={50} onChange={setNp} />
        <Slider label="Lilitan sekunder N₂" text={`${ns}`} value={ns} min={100} max={1000} step={50} onChange={setNs} />
      </div>
      <p className="mt-2 text-sm text-zinc-400">
        Vs = Vp × Ns/Np = {num(vp, 0)} × {ns}/{np} = <strong className="text-current">{num(t.vs, 1)} V</strong>; Is = Vs/R = {amp(t.is)}; Ip = Pin/Vp = {num(t.pin, 1)}/{num(vp, 0)} = <strong className="text-current">{amp(t.ip)}</strong>; η = Pout/Pin = {num(t.pout, 1)}/{num(t.pin, 1)} = {num((t.pout / t.pin) * 100, 0)}%.
      </p>
      <p className="mt-2 rounded-xl bg-zinc-800 px-3 py-2 text-sm text-zinc-300">
        Mengapa listrik jarak jauh bertegangan tinggi? Rugi kabel = I²R dengan I = P/V. Kirim daya {watt(t.pout)} lewat kabel {R_LINE} Ω: pada {num(vp, 0)} V rugi {watt(lossDirect)}, pada {num(t.vs, 1)} V rugi {watt(lossHigh)}. Contoh nyata 1 MW: pada 10 kV rugi {watt(lineLoss(1e6, 1e4, R_LINE))} (5%), dinaikkan ke 500 kV hanya {watt(lineLoss(1e6, 5e5, R_LINE))}.
      </p>
    </Frame>
  );
}
