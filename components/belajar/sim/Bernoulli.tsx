/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useRef, useState } from "react";
import Frame, { G, reducedMotion, simChip } from "./Frame";
import { Readout, Slider, Status } from "./FisikaKit";
import { useFixedStep } from "./useFixedStep";
import { num } from "../../../lib/sim/angka";
import { GRAV, RHO, area, jet, pipe, tankFlow, torricelli } from "../../../lib/sim/bernoulli";

const WATER = "#3b82c4";
const X1 = 130, X2 = 170, CY = 150, N = 36;
const PX_V = 14; // px per (m/s) per detik
const PRESET = {
  venturi: { d1: 10, d2: 5, dh: 0, p1: 200, v1: 2 },
  naik: { d1: 10, d2: 6, dh: 2, p1: 220, v1: 2.5 },
} as const;

const smooth = (x: number) => { const t = Math.max(0, Math.min(1, (x - X1) / (X2 - X1))); return t * t * (3 - 2 * t); };
const kpa = (pa: number) => num(pa / 1000, 1);

export default function Bernoulli({ title }: { title: string }) {
  const [mode, setMode] = useState<"pipa" | "tangki">("pipa");
  const [g, setG] = useState<{ d1: number; d2: number; dh: number; p1: number; v1: number }>({ ...PRESET.venturi });
  const [h, setH] = useState(3);
  const [dHole, setDHole] = useState(2);
  const still = reducedMotion();
  const set = (p: Partial<typeof g>) => setG((o) => ({ ...o, ...p }));

  const r = pipe(g);
  const w1 = g.d1 * 4.5, w2 = g.d2 * 4.5, y2 = CY - g.dh * 10;
  const wAt = (x: number) => w1 + (w2 - w1) * smooth(x);
  const cyAt = (x: number) => CY + (y2 - CY) * smooth(x);
  const vAt = (x: number) => g.v1 * (w1 / wAt(x)) ** 2;

  const parts = useRef(Array.from({ length: N }, (_, i) => ({ x: 20 + (i * 320) / N, f: ((i * 0.618) % 1) * 1.7 - 0.85 })));
  const redraw = useFixedStep(mode === "pipa" && !still, 1 / 60, (dt) => {
    for (const p of parts.current) { p.x += vAt(p.x) * PX_V * dt; if (p.x > 340) p.x -= 320; }
  });
  void redraw;

  const xs = Array.from({ length: 65 }, (_, i) => 20 + i * 5);
  const top = xs.map((x) => `${x} ${cyAt(x) - wAt(x) / 2}`);
  const bot = xs.map((x) => `${x} ${cyAt(x) + wAt(x) / 2}`).reverse();
  const outline = `M${top.join("L")}L${bot.join("L")}Z`;

  const tube = (x: number, pPa: number, label: string, hw: number, cy: number) => {
    const topY = cy - Math.max(0, pPa / (RHO * GRAV)) * 3.2;
    return (
      <g key={label}>
        <rect x={x - 5} y={topY} width="10" height={Math.max(0, cy - hw - topY)} fill={WATER} opacity="0.9" />
        <path d={`M${x - 5} ${cy - hw}V${Math.min(topY, cy - hw) - 2}M${x + 5} ${cy - hw}V${Math.min(topY, cy - hw) - 2}`} stroke="#e8efd6" strokeWidth="1.5" fill="none" />
        <text x={x} y={Math.max(11, Math.min(topY, cy - hw) - 6)} fontSize="10" textAnchor="middle" fill={G} fontWeight="700">{label} {kpa(pPa)} kPa</text>
      </g>
    );
  };
  const t1 = CY - (r.p1 / (RHO * GRAV)) * 3.2, t2 = y2 - (Math.max(0, r.p2) / (RHO * GRAV)) * 3.2;

  // Tangki: skala 22 px/m, lubang 1 m di atas tanah.
  const S = 22, ground = 200, holeY = ground - 1 * S, vT = torricelli(h), xr = jet(h, 1) * S;
  const stream = Array.from({ length: 21 }, (_, i) => { const x = (xr * i) / 20; return `${130 + x} ${holeY + (x * x) / (4 * h * S)}`; });

  const hint = "Ubah penampang, tinggi, dan tekanan: yang menyempit mengalir lebih cepat dan tekanannya turun. Atau bocorkan tangki.";
  const msg = mode === "tangki"
    ? { hot: false, t: `Air keluar ${num(vT)} m/s dan jatuh ${num(jet(h, 1))} m dari tangki; kecepatannya sama seperti benda jatuh bebas dari ${num(h)} m.` }
    : r.cavitation
      ? { hot: true, t: `P₂ ≤ 0: tekanan turun sampai air menguap (kavitasi). Perlebar bagian sempit atau turunkan kecepatan masuk.` }
      : r.v2 > g.v1 * 1.05
        ? { hot: false, t: `Di bagian sempit air ${num(r.v2 / g.v1, 1)}× lebih cepat, sehingga tekanannya turun ${kpa(r.p1 - r.p2)} kPa.` }
        : r.v2 < g.v1 * 0.95
          ? { hot: false, t: `Bagian ujung lebih lebar, air melambat ke ${num(r.v2)} m/s dan tekanan naik ${kpa(r.p2 - r.p1)} kPa.` }
          : { hot: false, t: `Penampang sama, kecepatan sama; selisih tekanan hanya dari beda tinggi ${num(g.dh, 1)} m.` };

  return (
    <Frame title={title} hint={hint}>
      <div className="mb-3 flex flex-wrap gap-1" role="group" aria-label="Pilih contoh">
        <button type="button" className={simChip} aria-pressed={mode === "pipa" && g.dh === 0} onClick={() => { setMode("pipa"); setG({ ...PRESET.venturi }); }}>Venturi</button>
        <button type="button" className={simChip} aria-pressed={mode === "pipa" && g.dh !== 0} onClick={() => { setMode("pipa"); setG({ ...PRESET.naik }); }}>Pipa naik</button>
        <button type="button" className={simChip} aria-pressed={mode === "tangki"} onClick={() => setMode("tangki")}>Tangki bocor</button>
      </div>
      <div className="sim-stage p-3 sm:p-4">
        {mode === "pipa" ? (
          <svg viewBox="0 0 360 230" role="img" aria-label={`Pipa air: kecepatan ${num(g.v1)} m/s di penampang ${g.d1} cm dan ${num(r.v2)} m/s di penampang ${g.d2} cm`} className="h-auto w-full">
            {tube(70, r.p1, "P₁", w1 / 2, CY)}
            {tube(250, r.p2, "P₂", w2 / 2, y2)}
            {t1 !== t2 && <path d={`M70 ${t1}H250V${t2}`} stroke={G} strokeWidth="1" strokeDasharray="3 3" fill="none" opacity="0.7" />}
            <path d={outline} fill="#1d2a3a" stroke="#e8efd6" strokeWidth="2.5" strokeLinejoin="round" />
            {parts.current.map((p, i) => (
              <circle key={i} cx={still ? 20 + (i * 320) / N : p.x} cy={cyAt(still ? 20 + (i * 320) / N : p.x) + p.f * (wAt(still ? 20 + (i * 320) / N : p.x) / 2 - 3)} r="2.6" fill={WATER} stroke="#bfe0ff" strokeWidth="0.6" />
            ))}
            <text x="75" y={CY + w1 / 2 + 16} fontSize="10" textAnchor="middle" fill="#e8efd6">A₁ · v₁ = {num(g.v1)} m/s</text>
            <text x="255" y={Math.min(224, y2 + w2 / 2 + 16)} fontSize="10" textAnchor="middle" fill="#e8efd6">A₂ · v₂ = {num(r.v2)} m/s</text>
            {g.dh !== 0 && <text x="340" y={(CY + y2) / 2 + 4} fontSize="10" textAnchor="end" fill="#8a9171">Δh {num(g.dh, 1)} m</text>}
          </svg>
        ) : (
          <svg viewBox="0 0 360 230" role="img" aria-label={`Tangki setinggi ${num(h)} m dengan lubang di dasar; air keluar ${num(vT)} m/s`} className="h-auto w-full">
            <rect x="20" y={holeY - h * S} width="110" height={h * S} fill={WATER} opacity="0.85" />
            <path d={`M20 ${holeY - 5 * S - 8}V${holeY}H130V${holeY - 5 * S - 8}`} fill="none" stroke="#e8efd6" strokeWidth="3" strokeLinejoin="round" />
            <rect x="15" y={holeY} width="120" height="8" fill="#3b4326" />
            <path d={`M130 ${holeY - h * S}V${holeY}`} stroke={G} strokeWidth="1.5" strokeDasharray="3 3" />
            <text x="75" y={holeY - h * S - 5} fontSize="10" textAnchor="middle" fill={G} fontWeight="700">h = {num(h)} m</text>
            <path d={`M${stream.join("L")}`} fill="none" stroke={WATER} strokeWidth={Math.max(2, dHole * 1.2)} strokeLinecap="round" strokeDasharray="6 4" className="sim-flow" />
            <path d={`M10 ${ground}H350`} stroke="#8a9171" strokeWidth="2" />
            <text x="345" y={ground + 14} fontSize="10" textAnchor="end" fill="#8a9171">tanah · lubang 1 m di atasnya</text>
            <text x={130 + xr} y={ground - 6} fontSize="10" textAnchor="middle" fill="#e8efd6">{num(jet(h, 1))} m</text>
          </svg>
        )}
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          {mode === "pipa" ? (
            <>
              <Readout label="v₁ → v₂" value={`${num(g.v1)} → ${num(r.v2)} m/s`} />
              <Readout label="P₁ → P₂" value={`${kpa(r.p1)} → ${kpa(r.p2)} kPa`} hot={r.cavitation} />
              <Readout label="Manometer Δh" value={`${num(r.dHead, 2)} m`} />
            </>
          ) : (
            <>
              <Readout label="Laju v" value={`${num(vT)} m/s`} />
              <Readout label="Debit Q" value={`${num(tankFlow(h, dHole) * 1000, 2)} L/s`} />
              <Readout label="Jangkauan" value={`${num(jet(h, 1))} m`} />
            </>
          )}
        </div>
        <Status hot={msg.hot}>{msg.t}</Status>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {mode === "pipa" ? (
          <>
            <Slider label="Diameter A₁" text={`${g.d1} cm`} value={g.d1} min={4} max={16} step={1} onChange={(v) => set({ d1: v })} />
            <Slider label="Diameter A₂" text={`${g.d2} cm`} value={g.d2} min={4} max={16} step={1} onChange={(v) => set({ d2: v })} />
            <Slider label="Beda tinggi (titik 2)" text={`${num(g.dh, 1)} m`} value={g.dh} min={-2} max={3} step={0.5} onChange={(v) => set({ dh: v })} />
            <Slider label="Tekanan masuk P₁" text={`${g.p1} kPa`} value={g.p1} min={100} max={300} step={10} onChange={(v) => set({ p1: v })} />
            <Slider label="Kecepatan masuk v₁" text={`${num(g.v1)} m/s`} value={g.v1} min={0.5} max={5} step={0.5} onChange={(v) => set({ v1: v })} />
          </>
        ) : (
          <>
            <Slider label="Tinggi air (h)" text={`${num(h)} m`} value={h} min={0.5} max={5} step={0.5} onChange={setH} />
            <Slider label="Diameter lubang" text={`${dHole} cm`} value={dHole} min={1} max={4} step={0.5} onChange={setDHole} />
          </>
        )}
      </div>
      <p className="mt-2 text-sm text-zinc-400">
        {mode === "pipa" ? (
          <>
            A₁v₁ = A₂v₂: {num(r.a1 * 1e4, 1)} cm² × {num(g.v1)} m/s = {num(r.a2 * 1e4, 1)} cm² × <strong className="text-current">{num(r.v2)} m/s</strong>.
            {" "}P₁ + ½ρv₁² = {kpa(r.p1)} + {kpa(0.5 * RHO * g.v1 ** 2)} = <strong className="text-current">{kpa(r.k1)} kPa</strong>; P₂ + ½ρv₂² + ρgh = {kpa(r.p2)} + {kpa(0.5 * RHO * r.v2 ** 2)} + {kpa(RHO * GRAV * g.dh)} = {kpa(r.k2)} kPa.
          </>
        ) : (
          <>v = √(2gh) = √(2 × {num(GRAV)} × {num(h)}) = <strong className="text-current">{num(vT)} m/s</strong>; Q = Av = {num(area(dHole) * 1e4, 2)} cm² × {num(vT)} m/s = {num(tankFlow(h, dHole) * 1000, 2)} L/s.</>
        )}
      </p>
    </Frame>
  );
}
