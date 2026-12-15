/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useRef, useState } from "react";
import Frame, { G, reducedMotion, simButton, simChip, simGhost } from "./Frame";
import { Feedback, HOT, INKTEXT, MUTED, Readout, range } from "./Parts";
import { useFixedStep } from "./useFixedStep";
import { GRAV, TARGETS, TARGET_R, at, flight, hit, path, type Planet } from "../../../lib/sim/proyektil";
import { num } from "../../../lib/sim/num-id";

const STEP = 1 / 60;
const X0 = 24, GY = 178, W = 320, H = 150;

export default function LabProyektil({ title }: { title: string }) {
  const [angle, setAngle] = useState(45);
  const [v0, setV0] = useState(20);
  const [h0, setH0] = useState(0);
  const [planet, setPlanet] = useState<Planet>("Bumi");
  const [ti, setTi] = useState(1);
  const [phase, setPhase] = useState<"idle" | "fly" | "done">("idle");
  const t = useRef(0);
  const still = reducedMotion();
  const g = GRAV[planet];
  const f = flight(angle, v0, h0, g);
  const d = TARGETS[ti];
  const speed = Math.max(1, f.T / 5); // lintasan panjang dipercepat agar tidak membosankan
  const redraw = useFixedStep(phase === "fly" && !still, STEP, (dt) => {
    t.current = Math.min(f.T, t.current + dt * speed);
    if (t.current >= f.T) { setPhase("done"); return false; }
  });

  const xMax = Math.max(f.range, d + TARGET_R) * 1.06, yMax = Math.max(f.hmax, h0, 4) * 1.12;
  const s = Math.min(W / xMax, H / yMax);
  const P = (p: { x: number; y: number }) => `${(X0 + p.x * s).toFixed(1)} ${(GY - p.y * s).toFixed(1)}`;
  const shown = phase === "idle" ? 0 : t.current;
  const trail = path(f, h0, g).filter((p) => p.x / (f.vx || 1) <= shown || !f.vx).map((p, i) => `${i ? "L" : "M"}${P(p)}`).join("");
  const ball = at(f, h0, g, shown);
  const cannonY = GY - h0 * s;
  const ok = hit(f.range, d);
  const diff = f.range - d;

  const stop = () => { setPhase("idle"); t.current = 0; };
  const fire = () => { t.current = still ? f.T : 0; setPhase(still ? "done" : "fly"); redraw(); };
  const set = (fn: (n: number) => void) => (e: { target: { value: string } }) => { fn(+e.target.value); stop(); };

  const tone = phase === "done" ? (ok ? "good" : "hot") : "info";
  const msg = phase === "idle"
    ? `Atur sudut dan kecepatan, lalu tekan Tembak. Target ada di ${d} m (toleransi ±${TARGET_R} m).`
    : phase === "fly" ? "Peluru meluncur: gerak horizontal tetap, gerak vertikal diperlambat gravitasi."
    : ok ? `Kena! Jangkauan ${num(f.range, 2)} m jatuh di dalam zona target ${d} m.`
    : diff < 0 ? `Kurang ${num(-diff, 2)} m dari target. Perbesar kecepatan awal atau ubah sudut mendekati 45°.`
    : `Kelewatan ${num(diff, 2)} m dari target. Kecilkan kecepatan awal atau ubah sudutnya.`;

  return (
    <Frame title={title} hint="Atur sudut, kecepatan, ketinggian, dan gravitasi, lalu tembak meriam ke target tanpa hambatan udara.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 190" role="img" aria-label={`Lintasan peluru, jangkauan ${num(f.range, 1)} meter, target ${d} meter`} className="h-auto w-full">
          <line x1="8" x2="352" y1={GY} y2={GY} stroke="#3b4326" strokeWidth="3" strokeLinecap="round" />
          {h0 > 0 && <rect x={X0 - 9} y={cannonY} width="18" height={GY - cannonY} fill="#2a2f1c" />}
          <rect x={X0 + d * s - TARGET_R * s} y={GY - 4} width={TARGET_R * 2 * s} height="8" rx="2" fill={phase === "done" && ok ? G : HOT} />
          <text x={X0 + d * s} y={GY + 16} fontSize="10" textAnchor="middle" fill={MUTED}>{d} m</text>
          <path d={trail} fill="none" stroke={G} strokeWidth="2.5" strokeDasharray="5 4" strokeLinecap="round" />
          <g transform={`translate(${X0} ${cannonY}) rotate(${-angle})`}><rect x="-4" y="-5" width="26" height="10" rx="3" fill={INKTEXT} /></g>
          <circle cx={X0} cy={cannonY} r="8" fill="#e8efd6" opacity="0.85" />
          {phase !== "idle" && <circle cx={X0 + ball.x * s} cy={GY - ball.y * s} r="5" fill={G} />}
        </svg>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Jangkauan" value={`${num(f.range, 2)} m`} />
          <Readout label="Tinggi maks." value={`${num(f.hmax, 2)} m`} />
          <Readout label="Waktu terbang" value={`${num(f.T, 2)} s`} />
        </div>
        <Feedback tone={tone}>{msg}</Feedback>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className={simButton} onClick={fire} disabled={phase === "fly"}>Tembak</button>
        <button type="button" className={simGhost} onClick={() => { setTi((ti + 1) % TARGETS.length); stop(); }}>Target berikutnya</button>
        <div className="inline-flex rounded-full bg-zinc-800 p-1" role="group" aria-label="Planet">
          {(Object.keys(GRAV) as Planet[]).map((p) => (
            <button key={p} type="button" className={simChip} aria-pressed={planet === p} onClick={() => { setPlanet(p); stop(); }}>{p}</button>
          ))}
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-bold">Sudut (θ): {angle}°
          <input type="range" min={0} max={90} step={1} value={angle} onChange={set(setAngle)} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Kecepatan awal (v₀): {num(v0, 0)} m/s
          <input type="range" min={5} max={40} step={1} value={v0} onChange={set(setV0)} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Ketinggian awal (h₀): {h0} m
          <input type="range" min={0} max={50} step={1} value={h0} onChange={set(setH0)} className={range} />
        </label>
        <p className="self-end text-sm font-bold">Gravitasi (g): {num(g, 2)} m/s² ({planet})</p>
      </div>
      <p className="mt-1 text-sm text-zinc-400">
        t = (v₀ sin θ + √((v₀ sin θ)² + 2gh₀)) / g = <strong className="text-current">{num(f.T, 2)} s</strong>; R = v₀ cos θ · t = {num(v0, 0)} × {num(Math.cos((angle * Math.PI) / 180), 2)} × {num(f.T, 2)} = <strong className="text-current">{num(f.range, 2)} m</strong>
      </p>
    </Frame>
  );
}
