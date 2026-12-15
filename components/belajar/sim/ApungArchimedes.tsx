import { useEffect, useRef, useState } from "react";
import Frame, { G, Glow, reducedMotion, simChip, simGhost } from "./Frame";
import { DEPTH, FLUIDS, G as GRAV, P_ATM, buoyancy, fraction, hydrostatic, num, sisi, state, stepBody, submerged, weight } from "../../../lib/sim/apung";
import type { Body } from "../../../lib/sim/apung";

const DT = 1 / 240;
const SC = 500; // piksel per meter
const Y0 = 80; // y permukaan cairan di SVG
const range = "min-h-11 w-full accent-[var(--color-matcha-400)]";
const FLUID_COLOR: Record<string, string> = { air: "#3b82c4", minyak: "#c9a227", laut: "#2a9d8f", raksa: "#9aa3ad" };
const RED = "#ff8a6b", BLUE = "#6bb8ff";

const dropFrom = (a: number): Body => ({ y: -a, v: 0 });
const settle = (b: Body, a: number, ro: number, rf: number) => {
  for (let i = 0; i < 240 * 20; i++) b = stepBody(b, a, ro, rf, DT);
  return b;
};

export default function ApungArchimedes({ title }: { title: string }) {
  const [rhoO, setRhoO] = useState(600);
  const [vol, setVol] = useState(1000); // cm³
  const [fid, setFid] = useState<(typeof FLUIDS)[number]["id"]>("air");
  const [h, setH] = useState(0.15);
  const fluid = FLUIDS.find((f) => f.id === fid)!;
  const a = sisi(vol);
  const [body, setBody] = useState<Body>(() => dropFrom(sisi(1000)));
  const live = useRef({ a, rhoO, rf: fluid.rho, body });
  live.current = { a, rhoO, rf: fluid.rho, body };

  useEffect(() => {
    if (!reducedMotion()) return;
    setBody(settle(live.current.body, a, rhoO, fluid.rho)); // tanpa animasi: langsung ke kesetimbangan
  }, [a, rhoO, fluid.rho]);

  useEffect(() => {
    if (reducedMotion()) return;
    let raf = 0, last = performance.now(), acc = 0;
    const loop = (t: number) => {
      acc += Math.min(0.1, (t - last) / 1000);
      last = t;
      const c = live.current;
      let b = c.body;
      for (; acc >= DT; acc -= DT) b = stepBody(b, c.a, c.rhoO, c.rf, DT);
      c.body = b;
      setBody(b);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const s = state(rhoO, fluid.rho);
  const frac = submerged(body.y, a) / a;
  const vSub = a * a * submerged(body.y, a);
  const W = weight(rhoO, a ** 3), FA = buoyancy(fluid.rho, vSub);
  const settled = Math.abs(FA - W) / W < 0.02 && Math.abs(body.v) < 0.01;
  const ph = hydrostatic(fluid.rho, h);
  const rest = fraction(rhoO, fluid.rho);
  const top = Y0 + body.y * SC, side = a * SC, cx = 180;
  const big = Math.max(W, FA);
  const lenW = 14 + (46 * W) / big, lenF = 6 + (54 * FA) / big;
  const floor = Y0 + DEPTH * SC;

  const feedback = !settled
    ? s === "tenggelam" ? "Benda bergerak turun: berat lebih besar daripada gaya apung." : "Benda bergerak menuju kesetimbangan, gaya apung dan berat sedang bersaing."
    : s === "mengapung" ? `Mengapung: ρ benda ${num(rhoO, 0)} < ρ cairan ${num(fluid.rho, 0)}, jadi ${num(rest * 100, 1)}% volumenya tercelup dan F_A = W.`
    : s === "melayang" ? `Melayang: massa jenis benda hampir sama dengan cairan, jadi F_A = W di kedalaman mana pun.`
    : `Tenggelam: F_A ${num(FA, 2)} N < W ${num(W, 2)} N; dasar bejana menahan benda dengan gaya ${num(W - FA, 2)} N.`;

  return (
    <Frame title={title} hint="Ubah massa jenis benda, volume, dan jenis cairan: benda naik atau turun sampai gaya apung seimbang dengan beratnya.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 250" role="img" aria-label={`Benda ${num(rhoO, 0)} kg/m³ dalam ${fluid.name}, tercelup ${num(frac * 100, 0)} persen`} className="h-auto w-full">
          <Glow id="apglow" />
          <rect x="60" y={Y0} width="240" height={DEPTH * SC} fill={FLUID_COLOR[fid]} opacity="0.4" />
          <path d={`M60 ${Y0 - 40}V${floor}H300V${Y0 - 40}`} fill="none" stroke="#e8efd6" strokeWidth="3" strokeLinejoin="round" />
          <path d={`M60 ${Y0}H300`} stroke={FLUID_COLOR[fid]} strokeWidth="2" />
          <path d={`M60 ${Y0 + h * SC}H300`} stroke="#f4f7ea" strokeWidth="1.5" strokeDasharray="4 4" />
          <text x="296" y={Y0 + h * SC - 4} fontSize="10" fill="#f4f7ea" textAnchor="end">h = {num(h, 2)} m</text>
          <rect x={cx - side / 2} y={top} width={side} height={side} fill="url(#simhex)" stroke="#12140d" strokeWidth="2" />
          <text x={cx} y={top + side / 2 + 4} fontSize="11" fontWeight="800" textAnchor="middle" fill="#12140d">{num(rhoO, 0)}</text>
          <path d={`M${cx} ${top + side / 2}v${lenW}`} stroke={RED} strokeWidth="3" strokeLinecap="round" />
          <path d={`M${cx - 5} ${top + side / 2 + lenW - 7}L${cx} ${top + side / 2 + lenW}L${cx + 5} ${top + side / 2 + lenW - 7}`} fill="none" stroke={RED} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <text x={cx + 9} y={top + side / 2 + lenW} fontSize="11" fontWeight="800" fill={RED}>W</text>
          {FA > 0 && <>
            <path d={`M${cx} ${top + side / 2}v${-lenF}`} stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
            <path d={`M${cx - 5} ${top + side / 2 - lenF + 7}L${cx} ${top + side / 2 - lenF}L${cx + 5} ${top + side / 2 - lenF + 7}`} fill="none" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <text x={cx + 9} y={top + side / 2 - lenF + 10} fontSize="11" fontWeight="800" fill={BLUE}>F<tspan fontSize="8" dy="2">A</tspan></text>
          </>}
          <text x="8" y="244" fontSize="10" fill="#8a9171">{fluid.name} · ρ = {num(fluid.rho, 0)} kg/m³ · panjang panah ∝ gaya</text>
        </svg>

        <div className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <Readout label="Tercelup" value={`${num(frac * 100, 1)}%`} />
          <Readout label="Gaya apung" value={`${num(FA, 2)} N`} color={BLUE} />
          <Readout label="Berat" value={`${num(W, 2)} N`} color={RED} />
          <Readout label={`P pada h ${num(h, 2)} m`} value={`${num(ph / 1e3, 2)} kPa`} />
        </div>
        <p role="status" className="mt-3 rounded-xl bg-zinc-800 px-3 py-2 text-sm font-bold text-zinc-300">{feedback}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1">
        {FLUIDS.map((f) => <button key={f.id} type="button" className={simChip} aria-pressed={fid === f.id} onClick={() => setFid(f.id)}>{f.name} {num(f.rho, 0)}</button>)}
        <button type="button" className={simGhost} onClick={() => setBody(dropFrom(a))}>Jatuhkan ulang</button>
      </div>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-bold">Massa jenis benda: {num(rhoO, 0)} kg/m³
          <input type="range" min={100} max={8000} step={50} value={rhoO} onChange={(e) => setRhoO(+e.target.value)} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Volume benda: {num(vol, 0)} cm³
          <input type="range" min={100} max={2000} step={50} value={vol} onChange={(e) => setVol(+e.target.value)} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold sm:col-span-2">Kedalaman ukur (h): {num(h, 2)} m
          <input type="range" min={0} max={DEPTH} step={0.01} value={h} onChange={(e) => setH(+e.target.value)} className={range} />
        </label>
      </div>
      <p className="mt-2 text-sm text-zinc-400">
        F<sub>A</sub> = ρ g V<sub>tercelup</sub> = ({num(fluid.rho, 0)})({num(GRAV, 1)})({num(vSub * 1e6, 0)}×10⁻⁶) = <strong className="text-current">{num(FA, 2)} N</strong>
        {" "}· P = ρ g h = ({num(fluid.rho, 0)})({num(GRAV, 1)})({num(h, 2)}) = <strong className="text-current">{num(ph / 1e3, 2)} kPa</strong> (mutlak: {num((ph + P_ATM) / 1e3, 1)} kPa)
      </p>
    </Frame>
  );
}

function Readout({ label, value, color = G }: { label: string; value: string; color?: string }) {
  return (
    <div className="rounded-xl bg-[#1d2213] px-1 py-2">
      <p className="text-[11px] text-[#a3ab8f]">{label}</p>
      <p className="text-sm font-extrabold sm:text-lg" style={{ color }}>{value}</p>
    </div>
  );
}
