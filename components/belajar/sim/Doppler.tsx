/* eslint-disable react-hooks/set-state-in-effect -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useEffect, useState } from "react";
import Frame, { G, reducedMotion, simGhost } from "./Frame";
import { Readout, Slider, Status, useLoop } from "./FisikaKit";
import { V, freqBack, freqFront, machAngle, rings } from "../../../lib/sim/doppler";
import { num } from "../../../lib/sim/angka";

const C = 40, T = 0.5, LIFE = 9, X0 = 50, XEND = 310, Y = 100, ORANGE = "#ffcf5a";

export default function Doppler({ title }: { title: string }) {
  const [mach, setMach] = useState(0.5);
  const [f, setF] = useState(440);
  const [t, setT] = useState(0);
  const [play, setPlay] = useState(false);
  useEffect(() => setPlay(!reducedMotion()), []);
  const vsPx = mach * C;
  useLoop(play, (dt) => setT((v) => (X0 + vsPx * (v + dt) > XEND ? 0 : v + dt)));
  const vs = mach * V;
  const sx = X0 + vsPx * t;
  const front = freqFront(f, vs), back = freqBack(f, vs);
  const ang = machAngle(mach);
  const th = ang === null ? 0 : (ang * Math.PI) / 180;
  const R = rings(t, vsPx, C, T, X0, LIFE);
  const fmtF = (v: number | null) => (v === null ? (mach === 1 ? "∞" : "tak ada") : `${num(v, 1)} Hz`);

  const teks = mach === 0 ? `Sumber diam: kedua pendengar menerima ${f} Hz, sama dengan frekuensi sumber.`
    : mach < 1 ? `Sumber mendekat: muka gelombang merapat di depan sehingga nada naik jadi ${num(front!, 1)} Hz, di belakang merenggang menjadi ${num(back, 1)} Hz.`
    : mach === 1 ? "Tepat kecepatan bunyi: muka gelombang menumpuk di depan sumber membentuk dinding bunyi, frekuensi di depan menuju tak hingga."
    : `Supersonik: sumber mendahului bunyinya, muka gelombang membentuk kerucut Mach (θ = ${num(ang!, 1)}°) dan pendengar di depan baru mendengar dentuman saat kerucut lewat.`;

  return (
    <Frame title={title} hint="Geser kecepatan sumber dari diam sampai 1,5 kali kecepatan bunyi dan lihat muka gelombang menumpuk lalu membentuk kerucut Mach.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 200" role="img" aria-label={`Sumber bunyi bergerak ${num(mach, 2)} kali kecepatan bunyi; frekuensi di depan ${fmtF(front)}, di belakang ${fmtF(back)}`} className="h-auto w-full">
          <clipPath id="dopclip"><rect x="0" y="0" width="360" height="200" /></clipPath>
          <g clipPath="url(#dopclip)">
            {R.map((q, i) => <circle key={i} cx={q.x} cy={Y} r={q.r} fill="none" stroke={G} strokeWidth="1.5" opacity={Math.max(0.15, 1 - q.r / 360)} />)}
            {ang !== null && [-1, 1].map((d) => <line key={d} x1={sx} y1={Y} x2={sx - 400 * Math.cos(th)} y2={Y + d * 400 * Math.sin(th)} stroke={ORANGE} strokeWidth="2.5" />)}
          </g>
          <circle cx={sx} cy={Y} r="7" fill={ORANGE} stroke="#12140d" strokeWidth="2" />
          <path d={`M${sx + 10} ${Y}h12m-5-4 5 4-5 4`} fill="none" stroke={ORANGE} strokeWidth="2" strokeLinecap="round" />
          {[[22, "belakang"], [338, "depan"]].map(([x, n]) => (
            <g key={n}><circle cx={x as number} cy={Y} r="9" fill="#12140d" stroke="#e8efd6" strokeWidth="2.5" /><text x={x as number} y={Y + 24} fontSize="10" textAnchor="middle" fill="#a3ab8f">{n}</text></g>
          ))}
        </svg>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Depan f′" value={fmtF(front)} />
          <Readout label="Belakang f′" value={fmtF(back)} />
          <Readout label="Mach" value={ang !== null ? `${num(mach, 2)} · ${num(ang, 1)}°` : num(mach, 2)} hot={mach >= 1} />
        </div>
        <Status hot={mach >= 1}>{teks}</Status>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Slider label="Kecepatan sumber" text={`${num(mach, 2)} × v = ${num(vs, 0)} m/s`} value={mach} min={0} max={1.5} step={0.05} onChange={(v) => { setMach(v); setT(0); }} />
        <Slider label="Frekuensi sumber" text={`${f} Hz`} value={f} min={200} max={1000} step={10} onChange={setF} />
      </div>
      <button type="button" className={`${simGhost} mt-3`} aria-pressed={play} onClick={() => setPlay((p) => !p)}>{play ? "Jeda" : "Jalankan"}</button>
      <p className="mt-2 text-sm text-zinc-400">f′ = f (v + v<sub>p</sub>) / (v ∓ v<sub>s</sub>); depan: {f} × ({V} + 0) / ({V} − {num(vs, 0)}) = <strong className="text-current">{fmtF(front)}</strong>; belakang: {f} × ({V} + 0) / ({V} + {num(vs, 0)}) = <strong className="text-current">{fmtF(back)}</strong> (pendengar diam, v<sub>p</sub> = 0, v = {V} m/s)</p>
    </Frame>
  );
}
