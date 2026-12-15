/* eslint-disable react-hooks/set-state-in-effect -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useEffect, useRef, useState } from "react";
import Frame, { G, reducedMotion, simChip } from "./Frame";
import { MOL_PER_PARTICLE, R, T_MAX, T_MIN, V_MAX, V_MIN, apply, makeParts, num, pressure, speedFor, step, vrms } from "../../../lib/sim/gas-ideal";
import type { Mode, Part } from "../../../lib/sim/gas-ideal";

const DT = 1 / 120;
const W = 300, H = 140, X0 = 20; // kotak di dalam SVG
const range = "min-h-11 w-full accent-[var(--color-matcha-400)]";
const MODES: { id: Mode; nama: string }[] = [
  { id: "isotermal", nama: "Isotermal (T tetap)" },
  { id: "isobarik", nama: "Isobarik (P tetap)" },
  { id: "isokhorik", nama: "Isokhorik (V tetap)" },
];
const P_MAX = 1000; // kPa, skala grafik

export default function GasIdeal({ title }: { title: string }) {
  const [mode, setMode] = useState<Mode>("isotermal");
  const [s, setS] = useState({ n: 0.2, T: 300, V: 3 });
  const [p0, setP0] = useState(() => pressure(0.2, 300, 3));
  const [rate, setRate] = useState(0);
  const [, tick] = useState(0);
  const parts = useRef<Part[]>(makeParts(40));
  const live = useRef({ w: s.V / V_MAX, T: s.T });
  live.current = { w: s.V / V_MAX, T: s.T };

  const N = Math.round(s.n / MOL_PER_PARTICLE);
  useEffect(() => {
    const ps = parts.current;
    if (ps.length > N) ps.length = N;
    else for (const p of makeParts(N - ps.length, ps.length + 11)) ps.push({ ...p, x: p.x * live.current.w });
    tick((x) => x + 1);
  }, [N]);

  useEffect(() => {
    if (reducedMotion()) return;
    let raf = 0, last = performance.now(), acc = 0, hits = 0, span = 0;
    const loop = (t: number) => {
      const el = Math.min(0.1, (t - last) / 1000);
      acc += el; span += el; last = t;
      for (; acc >= DT; acc -= DT) hits += step(parts.current, DT, live.current.w, W / H, speedFor(live.current.T));
      if (span >= 1) { setRate(hits / span); hits = 0; span = 0; }
      tick((x) => x + 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const P = pressure(s.n, s.T, s.V) / 1e3; // kPa
  const set = (input: { T?: number; V?: number; n?: number }) => setS(apply(mode, s, p0, input));
  const pickMode = (m: Mode) => { setMode(m); setP0(pressure(s.n, s.T, s.V)); };
  const pw = (s.V / V_MAX) * W;
  const hue = 210 - (170 * (s.T - T_MIN)) / (T_MAX - T_MIN);

  // Grafik P-V
  const gx = (V: number) => 40 + ((V - 0) / V_MAX) * 300, gy = (kp: number) => 150 - (Math.min(kp, P_MAX) / P_MAX) * 130;
  const line = mode === "isotermal"
    ? Array.from({ length: 41 }, (_, i) => { const V = V_MIN + (i * (V_MAX - V_MIN)) / 40; return `${i ? "L" : "M"}${gx(V)} ${gy(pressure(s.n, s.T, V) / 1e3)}`; }).join("")
    : mode === "isobarik" ? `M${gx(V_MIN)} ${gy(p0 / 1e3)}H${gx(V_MAX)}`
    : `M${gx(s.V)} ${gy(pressure(s.n, T_MIN, s.V) / 1e3)}V${gy(pressure(s.n, T_MAX, s.V) / 1e3)}`;

  const feedback = mode === "isotermal"
    ? `Suhu tetap ${s.T} K: volume ${num(s.V, 1)} L memberi tekanan ${num(P, 0)} kPa, dan P·V tetap ${num((P * s.V), 0)} J.`
    : mode === "isobarik"
      ? `Tekanan dijaga ${num(p0 / 1e3, 0)} kPa: suhu ${s.T} K membuat gas mengembang sampai ${num(s.V, 2)} L.`
      : `Volume dikunci ${num(s.V, 1)} L: suhu ${s.T} K membuat partikel ${s.T > 300 ? "lebih cepat" : "lebih lambat"} dan tekanan jadi ${num(P, 0)} kPa.`;

  return (
    <Frame title={title} hint="Ubah suhu, volume, atau jumlah partikel dan lihat molekul bergerak lebih cepat atau rapat, sementara grafik P-V menandai keadaannya.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 170" role="img" aria-label={`Wadah gas dengan piston: ${N} partikel, ${s.T} K, ${num(s.V, 1)} L, tekanan ${num(P, 0)} kPa`} className="h-auto w-full">
          <rect x={X0} y="14" width={pw} height={H} fill="#1d2213" />
          <path d={`M${X0 + pw} 14V${14 + H}H${X0}V14H${X0 + pw}`} fill="none" stroke="#e8efd6" strokeWidth="3" strokeLinejoin="round" />
          <rect x={X0 + pw} y="14" width="10" height={H} rx="2" fill="#8a9171" stroke="#12140d" strokeWidth="2" />
          <path d={`M${X0 + pw + 10} ${14 + H / 2}h${Math.max(8, 330 - X0 - pw - 10)}`} stroke="#8a9171" strokeWidth="5" strokeLinecap="round" />
          {parts.current.map((p, i) => <circle key={i} cx={X0 + p.x * W} cy={14 + p.y * H} r="3.2" fill={`hsl(${hue} 85% 62%)`} />)}
          <text x={X0} y="166" fontSize="10" fill="#8a9171">{N} partikel · v<tspan fontSize="8" dy="2">rms</tspan><tspan dy="-2"> ≈ {num(vrms(s.T), 0)} m/s (N₂)</tspan></text>
        </svg>

        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Tekanan (P)" value={`${num(P, 0)} kPa`} />
          <Readout label="Suhu (T)" value={`${s.T} K`} />
          <Readout label="Volume (V)" value={`${num(s.V, 1)} L`} />
        </div>
        <svg viewBox="0 0 360 180" role="img" aria-label="Grafik tekanan terhadap volume" className="mt-3 h-auto w-full">
          <path d="M40 150H340M40 150V16" stroke="#6f7a4c" strokeWidth="1.5" fill="none" />
          <path d={line} fill="none" stroke={G} strokeWidth="2" opacity="0.55" strokeDasharray="5 4" />
          <circle cx={gx(s.V)} cy={gy(P)} r="6" fill={G} stroke="#12140d" strokeWidth="2" />
          <text x="340" y="170" fontSize="10" fill="#8a9171" textAnchor="end">V (L), 0 – 5</text>
          <text x="4" y="14" fontSize="10" fill="#8a9171">P (kPa), 0 – 1000</text>
          <text x="340" y="30" fontSize="10" fill="#8a9171" textAnchor="end">{reducedMotion() ? "" : `${num(rate, 0)} tumbukan/s di piston`}</text>
        </svg>
        <p role="status" className="mt-3 rounded-xl bg-zinc-800 px-3 py-2 text-sm font-bold text-zinc-300">{feedback}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1">
        {MODES.map((m) => <button key={m.id} type="button" className={simChip} aria-pressed={mode === m.id} onClick={() => pickMode(m.id)}>{m.nama}</button>)}
      </div>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        {mode === "isotermal"
          ? <label className="grid gap-1 text-sm font-bold">Volume (geser piston): {num(s.V, 1)} L
              <input type="range" min={V_MIN} max={V_MAX} step={0.1} value={s.V} onChange={(e) => set({ V: +e.target.value })} className={range} />
            </label>
          : <label className="grid gap-1 text-sm font-bold">Suhu (T): {s.T} K
              <input type="range" min={T_MIN} max={T_MAX} step={10} value={s.T} onChange={(e) => set({ T: +e.target.value })} className={range} />
            </label>}
        <label className="grid gap-1 text-sm font-bold">Jumlah partikel: {N} ({num(s.n, 2)} mol)
          <input type="range" min={10} max={80} step={1} value={N} onChange={(e) => set({ n: +e.target.value * MOL_PER_PARTICLE })} className={range} />
        </label>
      </div>
      <p className="mt-2 text-sm text-zinc-400">P V = n R T → P = ({num(s.n, 2)})({num(R, 3)})({s.T}) / ({num(s.V * 1e-3, 4)}) = <strong className="text-current">{num(P, 0)} kPa</strong></p>
    </Frame>
  );
}

function Readout({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#1d2213] px-1 py-2">
      <p className="text-[11px] text-[#a3ab8f]">{label}</p>
      <p className="text-sm font-extrabold sm:text-lg" style={{ color: G }}>{value}</p>
    </div>
  );
}
