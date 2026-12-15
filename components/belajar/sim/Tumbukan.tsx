/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useReducer, useRef, useState } from "react";
import Frame, { G, reducedMotion, simButton, simChip, simGhost } from "./Frame";
import { BLUE, HOT, Status, range, useFixedLoop } from "./simKit";
import { PRESETS, TRACK, collide, create, kinetic, momentum, step, width } from "../../../lib/sim/tumbukan";
import { n } from "../../../lib/sim/num";

const DT = 1 / 240;
const SX = 336 / TRACK;
const sx = (x: number) => 12 + x * SX;

export default function Tumbukan({ title }: { title: string }) {
  const [P, setP] = useState({ ...PRESETS[0] });
  const [run, setRun] = useState(false);
  const [, force] = useReducer((q: number) => q + 1, 0);
  const { m1, v1, m2, v2, e } = P;
  const sim = useRef(create(m1, v1, m2, v2, e));
  const still = reducedMotion();
  const s = sim.current;

  const load = (q: typeof P) => { setP(q); sim.current = create(q.m1, q.v1, q.m2, q.v2, q.e); setRun(false); };
  const upd = (patch: Partial<typeof P>) => load({ ...P, ...patch });
  useFixedLoop(run && !still, DT, () => { step(s, DT); return !s.done; }, () => { force(); if (s.done) setRun(false); });
  const go = () => {
    if (still) { while (!s.done) step(s, DT); force(); } else { if (s.done) { sim.current = create(m1, v1, m2, v2, e); } setRun(!run); }
  };

  const after = collide(m1, v1, m2, v2, e);
  const p0 = momentum(m1, v1, m2, v2), p1 = momentum(m1, after.v1, m2, after.v2);
  const k0 = kinetic(m1, v1, m2, v2), k1 = kinetic(m1, after.v1, m2, after.v2);
  const approach = v1 > v2;
  const hit = s.hit >= 0;
  const msg = !approach ? "Balok 1 tidak lebih cepat dari balok 2: tidak akan ada tumbukan."
    : e === 1 ? "Lenting sempurna: momentum dan energi kinetik keduanya kekal."
    : e === 0 ? `Tidak lenting sama sekali: kedua balok menyatu, ${n(k0 - k1)} J energi kinetik hilang.`
    : `Lenting sebagian: momentum kekal, energi kinetik berkurang ${n(k0 - k1)} J (${n(((k0 - k1) / (k0 || 1)) * 100, 0)}%).`;
  const w1 = width(m1) * SX, w2 = width(m2) * SX;
  const arrow = (x: number, v: number, c: string) => v === 0 ? null : <path d={`M${x} 40h${v * 9}m${v > 0 ? -5 : 5} -4l${v > 0 ? 5 : -5} 4l${v > 0 ? -5 : 5} 4`} stroke={c} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />;
  const rows: [string, string, string][] = [
    ["Momentum total (kg·m/s)", n(p0), n(p1)],
    ["Energi kinetik (J)", n(k0), n(k1)],
    ["v₁ / v₂ (m/s)", `${n(v1)} / ${n(v2)}`, `${n(after.v1)} / ${n(after.v2)}`],
  ];

  return (
    <Frame title={title} hint="Atur massa, kecepatan, dan koefisien restitusi: momentum selalu kekal, tetapi energi kinetik hanya kekal jika e = 1.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 110" role="img" aria-label={`Balok ${n(m1)} kilogram dan ${n(m2)} kilogram pada lintasan, koefisien restitusi ${n(e)}`} className="h-auto w-full">
          <path d={`M12 98H348`} stroke="#e8efd6" strokeWidth="3" strokeLinecap="round" />
          <rect x={sx(s.x1)} y={98 - 14 - w1 * 0.35} width={w1} height={w1 * 0.35 + 14} rx="4" fill={G} stroke="#12140d" strokeWidth="1.5" />
          <rect x={sx(s.x2)} y={98 - 14 - w2 * 0.35} width={w2} height={w2 * 0.35 + 14} rx="4" fill={BLUE} stroke="#12140d" strokeWidth="1.5" />
          <text x={sx(s.x1) + w1 / 2} y="92" fontSize="10" textAnchor="middle" fill="#12140d" fontWeight="800">{n(m1, 1)} kg</text>
          <text x={sx(s.x2) + w2 / 2} y="92" fontSize="10" textAnchor="middle" fill="#12140d" fontWeight="800">{n(m2, 1)} kg</text>
          {arrow(sx(s.x1) + w1 / 2, s.v1, G)}
          {arrow(sx(s.x2) + w2 / 2, s.v2, BLUE)}
          {hit && <text x="180" y="14" fontSize="11" textAnchor="middle" fill={HOT} fontWeight="800">tumbukan!</text>}
        </svg>
        <div className="mt-2 grid grid-cols-[1.2fr_1fr_1fr] gap-x-2 gap-y-1 text-center text-xs tabular-nums">
          <span />
          <span className="font-bold text-zinc-400">Sebelum</span>
          <span className="font-bold text-zinc-400">Sesudah</span>
          {rows.flatMap(([l, a, b]) => [
            <span key={l} className="self-center text-left text-[11px] text-[#a3ab8f]">{l}</span>,
            <span key={l + "a"} className="rounded-lg bg-[#1d2213] py-2 text-sm font-extrabold" style={{ color: G }}>{a}</span>,
            <span key={l + "b"} className="rounded-lg bg-[#1d2213] py-2 text-sm font-extrabold" style={{ color: hit ? G : "#8a9171" }}>{b}</span>,
          ])}
        </div>
        <Status>{msg}</Status>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={go} className={simButton}>{still ? "Jalankan sampai selesai" : run ? "Jeda" : s.t > 0 && !s.done ? "Lanjut" : "Jalankan"}</button>
        <button type="button" onClick={() => load(P)} className={simGhost}>Ulangi</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="Preset">
        {PRESETS.map((p) => <button key={p.label} type="button" aria-pressed={P.e === p.e && m1 === p.m1 && v1 === p.v1 && m2 === p.m2 && v2 === p.v2} onClick={() => load({ ...p })} className={simChip}>{p.label}</button>)}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-bold">Massa balok 1 (m₁): {n(m1, 1)} kg
          <input type="range" min={0.5} max={5} step={0.5} value={m1} onChange={(ev) => upd({ m1: +ev.target.value })} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Massa balok 2 (m₂): {n(m2, 1)} kg
          <input type="range" min={0.5} max={5} step={0.5} value={m2} onChange={(ev) => upd({ m2: +ev.target.value })} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Kecepatan balok 1 (v₁): {n(v1, 1)} m/s
          <input type="range" min={-4} max={6} step={0.5} value={v1} onChange={(ev) => upd({ v1: +ev.target.value })} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Kecepatan balok 2 (v₂): {n(v2, 1)} m/s
          <input type="range" min={-4} max={6} step={0.5} value={v2} onChange={(ev) => upd({ v2: +ev.target.value })} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold sm:col-span-2">Koefisien restitusi (e): {n(e)}
          <input type="range" min={0} max={1} step={0.05} value={e} onChange={(ev) => upd({ e: +ev.target.value })} className={range} />
        </label>
      </div>
      <p className="mt-1 text-sm text-zinc-400">p = m₁v₁ + m₂v₂ = {n(m1, 1)}·{n(v1, 1)} + {n(m2, 1)}·{n(v2, 1)} = <strong className="text-current">{n(p0)} kg·m/s</strong>; v₁′ = (p − m₂·e·(v₁ − v₂)) / (m₁ + m₂) = <strong className="text-current">{n(after.v1)} m/s</strong>; v₂′ = (p + m₁·e·(v₁ − v₂)) / (m₁ + m₂) = <strong className="text-current">{n(after.v2)} m/s</strong></p>
    </Frame>
  );
}
