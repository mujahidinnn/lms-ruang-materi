import { useEffect, useState } from "react";
import Frame, { G, reducedMotion, simChip, simGhost } from "./Frame";
import { E, ME, dur, force, len, num, orbit, period, radius } from "../../../lib/sim/lorentz";

const DT = 1 / 120;
const SPIN = (2 * Math.PI) / 4; // putaran tampilan: 4 detik per lingkaran (waktu nyata diperlambat)
const range = "min-h-11 w-full accent-[var(--color-matcha-400)]";
const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
const sci = (x: number, d = 2) => {
  if (x === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(x)));
  return `${num(x / 10 ** e, d)}×10${String(e).split("").map((c) => SUP[c]).join("")}`;
};
const PRESETS = [
  { id: "elektron", nama: "Elektron", q: -1, lm: 0, lv: 6, B: 1 },
  { id: "proton", nama: "Proton", q: 1, lm: Math.log10(1836.15), lv: 5, B: 10 },
  { id: "alfa", nama: "Partikel alfa", q: 2, lm: Math.log10(7294.3), lv: 5, B: 10 },
];

export default function GayaLorentz({ title }: { title: string }) {
  const [q, setQ] = useState(-1); // kelipatan e
  const [lm, setLm] = useState(0); // log10(m / m_e)
  const [lv, setLv] = useState(6); // log10(v)
  const [B, setB] = useState(1); // mT
  const [dir, setDir] = useState<1 | -1>(1); // +1 keluar, -1 masuk bidang
  const [phase, setPhase] = useState(0.9);

  useEffect(() => {
    if (reducedMotion()) return;
    let raf = 0, last = performance.now(), acc = 0, ph = 0.9;
    const loop = (t: number) => {
      acc += Math.min(0.1, (t - last) / 1000);
      last = t;
      for (; acc >= DT; acc -= DT) ph += SPIN * DT;
      setPhase(ph);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const m = ME * 10 ** lm, v = 10 ** lv, Bt = B * 1e-3;
  const r = radius(q, m, v, Bt), T = period(q, m, Bt), F = force(q, v, Bt);
  const straight = !isFinite(r);
  const k = straight ? 300 / (2 * Math.PI) : 70 / r; // piksel per satuan lintasan
  const th = straight ? phase % (2 * Math.PI) : phase;
  const o = straight ? orbit(0, dir, 1, th) : orbit(q, dir, r, th);
  const cy = straight ? 0 : -o.s * r;
  const ox = straight ? 30 : 180, oy = 130;
  const X = ox + o.x * k, Y = oy - (o.y - cy) * k;
  const px = (a: number) => a * 32;
  const cw = o.s > 0;

  const feedback = q === 0 ? "Partikel netral: tidak ada gaya magnet, lintasannya lurus."
    : Bt === 0 ? "B = 0: tidak ada gaya magnet, partikel meluncur lurus dengan kecepatan tetap."
    : `Gaya tegak lurus kecepatan, jadi hanya membelokkan: lintasan lingkaran ${cw ? "searah" : "berlawanan arah"} jarum jam, jari-jari ${len(r)}.`;

  const preset = (p: (typeof PRESETS)[number]) => { setQ(p.q); setLm(p.lm); setLv(p.lv); setB(p.B); };

  return (
    <Frame title={title} hint="Atur muatan, massa, kecepatan, dan medan magnet: gaya Lorentz membelokkan partikel jadi lingkaran, dan B = 0 membuatnya lurus.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 260" role="img" aria-label={`Partikel bermuatan di medan magnet ${dir > 0 ? "keluar" : "masuk"} bidang, jari-jari ${len(r)}`} className="h-auto w-full">
          {Array.from({ length: 40 }, (_, i) => {
            const gx = 20 + (i % 8) * 46, gy = 20 + Math.floor(i / 8) * 55;
            return Bt === 0 ? null : dir > 0
              ? <g key={i} transform={`translate(${gx} ${gy})`} opacity="0.4"><circle r="6" fill="none" stroke="#3b4326" strokeWidth="1.5" /><circle r="1.8" fill="#6f7a4c" /></g>
              : <path key={i} transform={`translate(${gx} ${gy})`} d="M-4-4L4 4M4-4L-4 4" stroke="#6f7a4c" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />;
          })}
          {!straight && <circle cx={180} cy={130} r={70} fill="none" stroke="#3b4326" strokeWidth="2" strokeDasharray="4 5" />}
          {straight && <path d="M30 130H330" stroke="#3b4326" strokeWidth="2" strokeDasharray="4 5" />}
          <g transform={`translate(${X} ${Y})`}>
            {!straight && o.s !== 0 && <>
              <path d={`M0 0L${px(o.fx)} ${-px(o.fy)}`} stroke="#ff8a6b" strokeWidth="3" strokeLinecap="round" />
              <circle cx={px(o.fx)} cy={-px(o.fy)} r="3.5" fill="#ff8a6b" />
              <text x={px(o.fx) * 1.45} y={-px(o.fy) * 1.45 + 4} fontSize="12" fontWeight="800" fill="#ff8a6b" textAnchor="middle">F</text>
            </>}
            <path d={`M0 0L${px(o.vx)} ${-px(o.vy)}`} stroke="#6bb8ff" strokeWidth="3" strokeLinecap="round" />
            <circle cx={px(o.vx)} cy={-px(o.vy)} r="3.5" fill="#6bb8ff" />
            <text x={px(o.vx) * 1.4} y={-px(o.vy) * 1.4 + 4} fontSize="12" fontWeight="800" fill="#6bb8ff" textAnchor="middle">v</text>
            <circle r="8" fill={q > 0 ? "#ff8a6b" : q < 0 ? "#6bb8ff" : "#8a9171"} stroke="#12140d" strokeWidth="2" />
            <text y="4" fontSize="11" fontWeight="800" textAnchor="middle" fill="#12140d">{q > 0 ? "+" : q < 0 ? "−" : "0"}</text>
          </g>
          <text x="8" y="252" fontSize="10" fill="#8a9171">B {dir > 0 ? "● keluar bidang" : "✕ masuk bidang"} · gerak diperlambat</text>
        </svg>

        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Jari-jari (r)" value={straight ? "∞" : len(r)} />
          <Readout label="Periode (T)" value={straight ? "–" : dur(T)} />
          <Readout label="Gaya (F)" value={`${sci(F, 2)} N`} />
        </div>
        <p role="status" className="mt-3 rounded-xl bg-zinc-800 px-3 py-2 text-sm font-bold text-zinc-300">{feedback}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1">
        {PRESETS.map((p) => <button key={p.id} type="button" className={simChip} onClick={() => preset(p)}>{p.nama}</button>)}
      </div>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-bold">Muatan (q): {q > 0 ? "+" : q < 0 ? "−" : ""}{Math.abs(q)} e
          <input type="range" min={-3} max={3} step={1} value={q} onChange={(e) => setQ(+e.target.value)} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Massa (m): {sci(m, 2)} kg
          <input type="range" min={0} max={4} step={0.05} value={lm} onChange={(e) => setLm(+e.target.value)} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Kecepatan (v): {sci(v, 2)} m/s
          <input type="range" min={4} max={7} step={0.05} value={lv} onChange={(e) => setLv(+e.target.value)} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Medan magnet (B): {num(B, 1)} mT
          <input type="range" min={0} max={10} step={0.5} value={B} onChange={(e) => setB(+e.target.value)} className={range} />
        </label>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={simChip} aria-pressed={dir > 0} onClick={() => setDir(1)}>B keluar bidang ●</button>
        <button type="button" className={simChip} aria-pressed={dir < 0} onClick={() => setDir(-1)}>B masuk bidang ✕</button>
        <button type="button" className={simGhost} onClick={() => setB(B === 0 ? 1 : 0)}>{B === 0 ? "Hidupkan B" : "B = 0"}</button>
      </div>
      <p className="mt-2 text-sm text-zinc-400">
        r = m v / (|q| B) = ({sci(m)})({sci(v)}) / ({Math.abs(q)} × {sci(E)} × {sci(Bt)}) = <strong className="text-current">{straight ? "∞" : len(r)}</strong>
        {" "}· T = 2π m / (|q| B) = <strong className="text-current">{straight ? "∞" : dur(T)}</strong>
        {" "}· F = |q| v B = <strong className="text-current">{sci(F)} N</strong>
      </p>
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
