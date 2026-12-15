import { useState } from "react";
import Frame, { G, Glow, simButton, simChip } from "./Frame";
import { Readout, Slider, Status } from "./FisikaKit";
import { num } from "../../../lib/sim/angka";
import { kecerahan, ohm, satuan, selesaikan, type Topologi } from "../../../lib/sim/rangkaian";

const T: [Topologi, string][] = [["seri", "Seri"], ["paralel", "Paralel"], ["campuran", "Campuran"]];
const LAMPU: Record<Topologi, [number, number][]> = {
  seri: [[110, 40], [180, 40], [250, 40]],
  paralel: [[130, 100], [200, 100], [270, 100]],
  campuran: [[110, 40], [210, 100], [290, 100]],
};
const KABEL: Record<Topologi, string> = {
  seri: "M50 88V40H310V160H50V112",
  paralel: "M50 88V40H270M50 112V160H270M130 40V160M200 40V160M270 40V160",
  campuran: "M50 88V40H290M50 112V160H290M210 40V160M290 40V160",
};
const gelung = (x: number) => `M50 88V40H${x}V160H50V112`;
// Jalur aliran tiap lampu: seri satu gelung; lainnya gelung per cabang.
const ALIRAN: Record<Topologi, { d: string; k: number }[]> = {
  seri: [{ d: "M50 88V40H310V160H50V112", k: 0 }],
  paralel: [130, 200, 270].map((x, k) => ({ d: gelung(x), k })),
  campuran: [210, 290].map((x, k) => ({ d: gelung(x), k: k + 1 })),
};
const SAKLAR: Record<Topologi, number> = { seri: 180, paralel: 110, campuran: 130 };

export default function RangkaianSeriParalel({ title }: { title: string }) {
  const [topo, setTopo] = useState<Topologi>("seri");
  const [V, setV] = useState(10);
  const [R, setR] = useState<[number, number, number]>([100, 200, 300]);
  const [putus, setPutus] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [saklar, setSaklar] = useState(true);
  const h = selesaikan({ V, R, topo, putus, saklar });
  const pos = LAMPU[topo];
  const sx = SAKLAR[topo];
  const flow = (i: number) => 1.8 - 1.55 * Math.max(0, Math.min(1, (Math.log10(Math.max(i, 1e-6)) + 3) / 3));
  const nPutus = putus.filter(Boolean).length;
  const nyala = h.P.filter((p) => p > 1e-9).length;

  const pesan = !saklar
    ? "Saklar terbuka: rangkaian tidak tertutup, tidak ada arus dan semua lampu padam."
    : nPutus
      ? topo === "seri"
        ? "Satu lampu putus: pada rangkaian seri arus hanya punya satu jalur, jadi semua lampu padam."
        : nyala
          ? topo === "paralel"
            ? "Lampu yang putus padam, lampu lain tetap menyala karena tiap cabang punya jalur sendiri."
            : putus[0] ? "Lampu 1 putus: sumber arus terputus, semua padam." : "Satu cabang paralel putus: lampu cabang lain tetap menyala, arus total berubah."
          : "Semua jalur terputus: tidak ada arus."
      : topo === "seri"
        ? "Seri: arus sama di setiap lampu, tegangan terbagi sebanding hambatan."
        : topo === "paralel"
          ? "Paralel: tegangan sama di setiap lampu, arus terbagi berbanding terbalik dengan hambatan."
          : "Campuran: arus lampu 1 terbagi ke lampu 2 dan 3 (hukum Kirchhoff arus), tegangannya terbagi.";
  const rumus = topo === "seri" ? `R = R₁ + R₂ + R₃ = ${R[0]} + ${R[1]} + ${R[2]}` : topo === "paralel" ? `1/R = 1/${R[0]} + 1/${R[1]} + 1/${R[2]}` : `R = R₁ + (R₂ ∥ R₃) = ${R[0]} + (${R[1]} ∥ ${R[2]})`;

  return (
    <Frame title={title} hint="Susun tiga lampu seri, paralel, atau campuran, lalu putuskan satu lampu dan lihat mana yang padam.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 200" role="img" aria-label={`Rangkaian ${topo} dengan baterai ${V} volt dan tiga lampu; arus total ${satuan(h.iTotal, "A")}`} className="h-auto w-full">
          <Glow id="rglow" />
          <path d={KABEL[topo]} fill="none" stroke="#3b4326" strokeWidth="3" strokeLinejoin="round" />
          {ALIRAN[topo].map(({ d, k }) => h.I[k] > 0 && (
            <path key={d} d={d} fill="none" stroke={G} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="0.1 17.9" className="sim-flow" style={{ animationDuration: `${flow(h.I[k]) * 0.9}s` }} />
          ))}
          {/* baterai */}
          <rect x="34" y="84" width="32" height="32" fill="#12140d" />
          <path d="M38 90h24M44 97h12M38 104h24M44 111h12" stroke="#e8efd6" strokeWidth="3" strokeLinecap="round" />
          <text x="70" y="94" fontSize="11" fontWeight="700" fill={G}>+</text>
          <text x="70" y="112" fontSize="11" fontWeight="700" fill="#e8efd6">{V} V</text>
          {/* saklar */}
          <rect x={sx - 14} y="152" width="28" height="16" fill="#12140d" />
          <circle cx={sx - 12} cy="160" r="3" fill="#e8efd6" />
          <circle cx={sx + 12} cy="160" r="3" fill="#e8efd6" />
          <path d={saklar ? `M${sx - 12} 160H${sx + 12}` : `M${sx - 12} 160L${sx + 8} 148`} stroke={saklar ? G : "#ff6b4a"} strokeWidth="3" strokeLinecap="round" />
          {/* lampu */}
          {pos.map(([x, y], k) => {
            const b = kecerahan(h.P[k]);
            return (
              <g key={k}>
                <circle cx={x} cy={y} r="15" fill="#12140d" />
                <circle cx={x} cy={y} r="14" fill="#ffe27a" opacity={0.06 + 0.94 * b} filter={b > 0.1 ? "url(#rglow)" : undefined} />
                <circle cx={x} cy={y} r="14" fill="none" stroke={putus[k] ? "#8a9171" : "#e8efd6"} strokeWidth="2.5" strokeDasharray={putus[k] ? "4 3" : undefined} />
                <path d="M-6 -6L6 6M-6 6L6 -6" transform={`translate(${x} ${y})`} stroke={putus[k] ? "#ff6b4a" : "#e8efd6"} strokeWidth="2" strokeLinecap="round" opacity={putus[k] ? 1 : 0.5} />
                <text x={y === 40 ? x : x + 20} y={y === 40 ? y - 22 : y + 4} fontSize="10" fontWeight="700" textAnchor={y === 40 ? "middle" : "start"} fill="#a3ab8f">L{k + 1}</text>
              </g>
            );
          })}
          <text x="8" y="194" fontSize="10" fill="#8a9171">titik bergerak = arus dari kutub + ke kutub −</text>
        </svg>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="R total" value={ohm(h.rTotal)} />
          <Readout label="Arus total" value={satuan(h.iTotal, "A")} />
          <Readout label="Daya total" value={satuan(h.pTotal, "W")} />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
          {[0, 1, 2].map((k) => (
            <div key={k} className="min-w-0 rounded-xl bg-zinc-800 px-1 py-2">
              <p className="font-bold text-zinc-300">Lampu {k + 1}{putus[k] ? " (putus)" : ""}</p>
              <p>{satuan(h.I[k], "A")}</p>
              <p>{satuan(h.Vk[k], "V")}</p>
              <p>{satuan(h.P[k], "W")}</p>
            </div>
          ))}
        </div>
        <Status hot={!saklar || (nPutus > 0 && nyala === 0)}>{pesan}</Status>
      </div>

      <div className="mt-4 flex flex-wrap gap-1" role="group" aria-label="Susunan">
        {T.map(([k, n]) => <button key={k} type="button" aria-pressed={topo === k} onClick={() => setTopo(k)} className={simChip}>{n}</button>)}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Tegangan (V)" text={`${num(V, 1)} V`} value={V} min={1} max={12} step={0.5} onChange={setV} />
        {[0, 1, 2].map((k) => (
          <Slider key={k} label={`Hambatan R${k + 1}`} text={`${R[k]} Ω`} value={R[k]} min={10} max={500} step={10} onChange={(v) => setR(R.map((x, i) => (i === k ? v : x)) as [number, number, number])} />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => setSaklar(!saklar)} className={simButton}>{saklar ? "Buka saklar" : "Tutup saklar"}</button>
        {[0, 1, 2].map((k) => (
          <button key={k} type="button" aria-pressed={putus[k]} onClick={() => setPutus(putus.map((x, i) => (i === k ? !x : x)) as [boolean, boolean, boolean])} className={`${simChip} bg-zinc-800`}>Putus lampu {k + 1}</button>
        ))}
      </div>
      <p className="mt-3 text-sm text-zinc-400">{rumus} = <strong className="text-current">{ohm(h.rTotal)}</strong>; I = V / R = {num(V, 1)} / {ohm(h.rTotal)} = <strong className="text-current">{satuan(h.iTotal, "A")}</strong></p>
      <p className="mt-1 text-sm text-zinc-400">Tiap lampu: V = I · R, P = V · I (Σ V seri = V sumber; Σ I cabang = I total).</p>
    </Frame>
  );
}
