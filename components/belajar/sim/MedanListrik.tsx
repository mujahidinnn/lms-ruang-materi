import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import Frame, { G, reducedMotion, simButton, simChip, simGhost } from "./Frame";
import { K, MAX_CHARGES, PRESETS, SIZE, coulomb, fieldAt, nearestPair, num, si, stepProbe } from "../../../lib/sim/medan-listrik";
import type { Charge, Probe } from "../../../lib/sim/medan-listrik";

const PX = 640; // piksel per meter (bidang 0,5 m = 320 px)
const POS = "#ff8a6b", NEG = "#6bb8ff";
const DT = 1 / 240;
const START: Probe = { x: 0.25, y: 0.07, vx: 0, vy: 0 };
const clamp = (x: number) => Math.min(SIZE - 0.015, Math.max(0.015, x));

export default function MedanListrik({ title }: { title: string }) {
  const [cs, setCs] = useState<Charge[]>(PRESETS.dipol);
  const [sel, setSel] = useState(0);
  const [probe, setProbe] = useState<Probe>(START);
  const [run, setRun] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<number | null>(null); // -1 = muatan uji
  const live = useRef({ cs, probe });
  live.current = { cs, probe };

  useEffect(() => {
    if (!run) return;
    let raf = 0, last = performance.now(), acc = 0;
    const loop = (t: number) => {
      acc += Math.min(0.1, (t - last) / 1000);
      last = t;
      let p = live.current.probe;
      for (; acc >= DT; acc -= DT) p = stepProbe(p, live.current.cs, DT);
      live.current.probe = p;
      setProbe(p);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [run]);

  const release = () => {
    if (reducedMotion()) { // tanpa animasi: langsung hitung posisi akhir
      let p = { ...probe, vx: 0, vy: 0 };
      for (let i = 0; i < 240 * 4; i++) p = stepProbe(p, cs, DT);
      setProbe(p);
    } else setRun(true);
  };
  const reset = () => { setRun(false); setProbe(START); };
  const add = (q: number) => {
    if (cs.length >= MAX_CHARGES) return;
    setCs([...cs, { x: 0.1 + 0.3 * ((cs.length * 0.37) % 1), y: 0.15 + 0.2 * ((cs.length * 0.61) % 1), q }]);
    setSel(cs.length);
  };
  const del = () => { if (cs.length) { setCs(cs.filter((_, i) => i !== sel)); setSel(0); } };
  const preset = (k: string) => { setCs(PRESETS[k]); setSel(0); };

  const at = (e: PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: clamp(((e.clientX - r.left) / r.width) * SIZE), y: clamp(((e.clientY - r.top) / r.height) * SIZE) };
  };
  const down = (i: number) => (e: PointerEvent) => {
    drag.current = i;
    if (i >= 0) setSel(i); else setRun(false);
    (e.target as Element).setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const i = drag.current;
    if (i === null) return;
    const p = at(e);
    if (i < 0) setProbe({ ...p, vx: 0, vy: 0 });
    else setCs(cs.map((c, k) => (k === i ? { ...c, ...p } : c)));
  };

  const pair = nearestPair(cs);
  const f = pair ? coulomb(pair.a.q, pair.b.q, pair.r) : 0;
  const { e } = fieldAt(cs, probe.x, probe.y);
  const speed = Math.hypot(probe.vx, probe.vy);
  const s = cs[sel];

  const feedback = !pair
    ? cs.length === 0 ? "Belum ada muatan: tambahkan muatan + atau − untuk melihat medannya." : "Satu muatan saja: medan menyebar lurus keluar (+) atau masuk (−); tambah satu lagi untuk melihat gaya Coulomb."
    : f > 0
      ? `Muatan sejenis saling tolak dengan gaya ${si(f, "N")} pada jarak ${num(pair.r * 100, 1)} cm; dekatkan dan gayanya melonjak.`
      : f < 0
        ? `Muatan berlawanan saling tarik dengan gaya ${si(-f, "N")} pada jarak ${num(pair.r * 100, 1)} cm; jauhkan dan gayanya melemah.`
        : "Muatan bertumpuk: jaraknya nol, jadi gaya tak terhingga. Geser salah satu.";

  return (
    <Frame title={title} hint="Seret muatan atau muatan uji (lingkaran kosong), lalu lepas muatan uji dan lihat ia bergerak mengikuti gaya.">
      <div className="sim-stage p-3 sm:p-4">
        <svg ref={svg} viewBox="0 0 320 320" role="img" aria-label={`Bidang medan listrik dengan ${cs.length} muatan titik`} className="mx-auto h-auto w-full max-w-[420px] select-none" onPointerMove={move} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
          <rect x="0.5" y="0.5" width="319" height="319" fill="none" stroke="#3b4326" />
          {Array.from({ length: 64 }, (_, k) => {
            const gx = ((k % 8) + 0.5) * 40, gy = (Math.floor(k / 8) + 0.5) * 40;
            const f2 = fieldAt(cs, gx / PX, gy / PX);
            if (f2.e < 1) return null;
            const L = 6 + 14 * Math.min(1, Math.log10(1 + f2.e / 1e3) / 4);
            const a = (Math.atan2(f2.ey, f2.ex) * 180) / Math.PI;
            return <path key={k} d={`M${-L} 0H${L}M${L - 5} -3.5L${L} 0L${L - 5} 3.5`} transform={`translate(${gx} ${gy}) rotate(${a})`} fill="none" stroke={G} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity={0.25 + 0.6 * Math.min(1, Math.log10(1 + f2.e / 1e3) / 4)} />;
          })}
          {cs.map((c, i) => (
            <g key={i} transform={`translate(${c.x * PX} ${c.y * PX})`} onPointerDown={down(i)} style={{ touchAction: "none", cursor: "grab" }}>
              <circle r="22" fill="transparent" />
              <circle r={9 + Math.abs(c.q) * 1.6} fill={c.q > 0 ? POS : NEG} stroke={i === sel ? "#f4f7ea" : "#12140d"} strokeWidth={i === sel ? 3 : 2} />
              <text textAnchor="middle" y="4" fontSize="13" fontWeight="800" fill="#12140d" pointerEvents="none">{c.q > 0 ? "+" : "−"}</text>
            </g>
          ))}
          <g transform={`translate(${probe.x * PX} ${probe.y * PX})`} onPointerDown={down(-1)} style={{ touchAction: "none", cursor: "grab" }}>
            <circle r="22" fill="transparent" />
            <circle r="6" fill="#12140d" stroke="#f4f7ea" strokeWidth="2" />
            <text textAnchor="middle" y="-10" fontSize="10" fill="#f4f7ea" fontWeight="700" pointerEvents="none">uji +</text>
          </g>
          <text x="8" y="312" fontSize="10" fill="#8a9171">bidang 0,5 m × 0,5 m</text>
        </svg>

        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Jarak (r)" value={pair ? `${num(pair.r, 3)} m` : "–"} />
          <Readout label="Gaya Coulomb" value={pair ? si(Math.abs(f), "N") : "–"} />
          <Readout label="Medan di uji" value={si(e, "N/C")} />
        </div>
        <p role="status" className="mt-3 rounded-xl bg-zinc-800 px-3 py-2 text-sm font-bold text-zinc-300">{feedback}</p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={simButton} disabled={cs.length >= MAX_CHARGES} onClick={() => add(2)}>+ Muatan +</button>
        <button type="button" className={simButton} disabled={cs.length >= MAX_CHARGES} onClick={() => add(-2)}>+ Muatan −</button>
        <button type="button" className={simGhost} disabled={!cs.length} onClick={del}>Hapus terpilih</button>
        <button type="button" className={simButton} onClick={run ? () => setRun(false) : release}>{run ? "Tahan uji" : "Lepas muatan uji"}</button>
        <button type="button" className={simGhost} onClick={reset}>Taruh ulang uji</button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1">
        <span className="px-2 text-sm font-bold">Preset:</span>
        <button type="button" className={simChip} onClick={() => preset("dipol")}>Dipol</button>
        <button type="button" className={simChip} onClick={() => preset("sejenis")}>Dua muatan sejenis</button>
      </div>
      {s && (
        <label className="mt-2 grid gap-1 text-sm font-bold">Besar muatan terpilih: {s.q > 0 ? "+" : "−"}{num(Math.abs(s.q), 1)} µC
          <input type="range" min={0.5} max={5} step={0.5} value={Math.abs(s.q)} onChange={(ev) => setCs(cs.map((c, i) => (i === sel ? { ...c, q: Math.sign(c.q) * +ev.target.value } : c)))} className="min-h-11 w-full accent-[var(--color-matcha-400)]" />
        </label>
      )}
      <p className="mt-1 text-sm text-zinc-400">
        {pair ? <>F = k q₁ q₂ / r² = {num(K / 1e9, 2)}×10⁹ × ({num(pair.a.q, 1)}×10⁻⁶)({num(pair.b.q, 1)}×10⁻⁶) / ({num(pair.r, 3)})² = <strong className="text-current">{si(Math.abs(f), "N")}</strong></> : <>E = k q / r², k = {num(K / 1e9, 2)}×10⁹ N·m²/C²</>}
        {" "}· E<sub>uji</sub> = {si(e, "N/C")}{speed > 0.001 ? ` · v = ${num(speed, 2)} m/s` : ""}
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
