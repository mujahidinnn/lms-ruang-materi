import { useState } from "react";
import Frame, { G, INK, simChip } from "./Frame";
import { Readout, Status, HOT, BLUE } from "./simKit";
import { Arrow } from "./Parts";
import { ELEKTRON_VALENSI, MOLEKUL, analisis, bebasLigan, dipolIkatan, subskrip, ADA_DIPOL } from "../../../lib/sim/vsepr";
import type { Posisi } from "../../../lib/sim/vsepr";

const L = 58;
const rad = (d: number) => (d * Math.PI) / 180;
const at = (sudut: number, r: number) => ({ x: r * Math.cos(rad(sudut)), y: -r * Math.sin(rad(sudut)) });

function Dots({ sudut, jarak, cx = 0, cy = 0 }: { sudut: number; jarak: number; cx?: number; cy?: number }) {
  const c = at(sudut, jarak), n = at(sudut + 90, 3.6);
  return <g fill={G}><circle cx={cx + c.x + n.x} cy={cy + c.y + n.y} r="2.4" /><circle cx={cx + c.x - n.x} cy={cy + c.y - n.y} r="2.4" /></g>;
}

function Ikatan({ p, orde, mode }: { p: Posisi; orde: number; mode: "lewis" | "bentuk" }) {
  const e = at(p.sudut, L), n = at(p.sudut + 90, 1);
  const gaya = mode === "lewis" ? "p" : p.gaya;
  if (gaya === "w") {
    const w = { x: n.x * 5, y: n.y * 5 };
    return <path d={`M0 0L${e.x + w.x} ${e.y + w.y}L${e.x - w.x} ${e.y - w.y}Z`} fill="#e8efd6" />;
  }
  const offs = orde === 1 ? [0] : orde === 2 ? [-3.2, 3.2] : [-4.5, 0, 4.5];
  return (
    <g stroke="#e8efd6" strokeWidth="2.4" strokeLinecap="round" strokeDasharray={gaya === "d" ? "3.5 3.5" : undefined}>
      {offs.map((o) => <line key={o} x1={n.x * o} y1={n.y * o} x2={e.x + n.x * o} y2={e.y + n.y * o} />)}
    </g>
  );
}

export default function StrukturLewis({ title }: { title: string }) {
  const [id, setId] = useState("h2o");
  const [mode, setMode] = useState<"lewis" | "bentuk">("lewis");
  const a = analisis(MOLEKUL.find((m) => m.id === id)!);
  const { molekul: m, geo } = a;
  const eIkat = m.ligan.reduce((s, l) => s + l.orde, 0), ev = ELEKTRON_VALENSI[m.pusat];
  const adaDipol = m.ligan.some((_, i) => Math.abs(dipolIkatan(m, i)) >= ADA_DIPOL);
  const sudutPendek = geo.sudut.match(/[\d,]+°/)?.[0];
  const [b0, b1] = geo.busur;
  const arc = (() => {
    const p0 = geo.gambarLigan[b0]?.sudut, p1 = geo.gambarLigan[b1]?.sudut;
    if (p0 === undefined || p1 === undefined || b0 === b1 || !sudutPendek) return null;
    const d = ((p1 - p0 + 540) % 360) - 180; // selisih bertanda terpendek
    const s = at(p0, 24), e = at(p0 + d, 24), mid = at(p0 + d / 2, 40);
    return { path: `M${s.x} ${s.y}A24 24 0 0 ${d > 0 ? 0 : 1} ${e.x} ${e.y}`, mid };
  })();

  return (
    <Frame title={title} hint="Pilih molekul: lihat pasangan elektron ikatan dan bebas, lalu bentuk, sudut, dan kepolarannya menurut VSEPR.">
      <div className="mb-3 flex flex-wrap gap-1" role="group" aria-label="Pilih molekul">
        {MOLEKUL.map((x) => (
          <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => setId(x.id)} className={`${simChip} !px-3 bg-zinc-800`}>{subskrip(x.rumus)}</button>
        ))}
      </div>

      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="-110 -92 220 184" role="img" aria-label={`${m.nama} ${m.rumus}: ${geo.domain} domain elektron, bentuk ${geo.bentuk}, ${a.polar ? "polar" : "nonpolar"}`} className="mx-auto h-auto w-full max-w-sm">
          {/* ikatan */}
          {m.ligan.map((l, i) => <Ikatan key={i} p={geo.gambarLigan[i]} orde={l.orde} mode={mode} />)}
          {/* dipol ikatan */}
          {mode === "bentuk" && m.ligan.map((_, i) => {
            const d = dipolIkatan(m, i);
            if (Math.abs(d) < ADA_DIPOL) return null;
            const s = geo.gambarLigan[i].sudut, mid = at(s, L * 0.5), n = at(s + 90, 6.5);
            const dir = d > 0 ? s : s + 180, t = at(dir, 7), b = at(dir + 90, 4.5);
            return <path key={i} d={`M${mid.x + n.x + t.x} ${mid.y + n.y + t.y}L${mid.x + n.x - t.x + b.x} ${mid.y + n.y - t.y + b.y}L${mid.x + n.x - t.x - b.x} ${mid.y + n.y - t.y - b.y}Z`} fill={BLUE} />;
          })}
          {/* sudut */}
          {mode === "bentuk" && arc && (
            <g>
              <path d={arc.path} fill="none" stroke={G} strokeWidth="1.8" />
              <text x={arc.mid.x} y={arc.mid.y} fontSize="10" fontWeight="700" textAnchor="middle" dominantBaseline="middle" fill={G} stroke={INK} strokeWidth="3" paintOrder="stroke">{sudutPendek}</text>
            </g>
          )}
          {/* atom ligan */}
          {m.ligan.map((l, i) => {
            const p = geo.gambarLigan[i], c = at(p.sudut, L), n = bebasLigan(l);
            const offs = n === 1 ? [0] : n === 2 ? [-55, 55] : n === 3 ? [-80, 0, 80] : [];
            return (
              <g key={i}>
                {offs.map((o) => <Dots key={o} sudut={p.sudut + o} jarak={18} cx={c.x} cy={c.y} />)}
                <circle cx={c.x} cy={c.y} r="11" fill={INK} stroke="#3b4326" strokeWidth="1.5" />
                <text x={c.x} y={c.y} fontSize="12" fontWeight="800" textAnchor="middle" dominantBaseline="central" fill="#e8efd6">{l.s}</text>
              </g>
            );
          })}
          {/* pusat */}
          {geo.gambarBebas.map((b, i) => <Dots key={i} sudut={b.sudut} jarak={25} />)}
          <circle r="12" fill={INK} stroke={G} strokeWidth="1.8" />
          <text fontSize="13" fontWeight="800" textAnchor="middle" dominantBaseline="central" fill={G}>{m.pusat}</text>
          {/* dipol total */}
          {mode === "bentuk" && a.dipol && (
            <Arrow x1={-a.dipol.x * 14 + 0} y1={a.dipol.y * 14} x2={a.dipol.x * 44} y2={-a.dipol.y * 44} color={HOT} />
          )}
        </svg>
        <p className="mt-1 text-center text-[11px] text-zinc-400">
          {mode === "lewis" ? "Garis = pasangan ikatan; titik berpasangan = pasangan elektron bebas." : `Segitiga biru = dipol ikatan${a.dipol ? "; panah jingga = dipol total (ke sisi δ−)" : ""}. Garis putus-putus menjauhi pengamat, baji mendekat.`}
        </p>
        <div className="mt-2 grid grid-cols-4 gap-2 text-center">
          <Readout label="Domain" value={String(geo.domain)} />
          <Readout label="Ikatan" value={String(geo.ligan)} />
          <Readout label="PEB pusat" value={String(geo.bebas)} />
          <Readout label="Notasi" value={geo.axe} />
        </div>
        <Status hot={a.polar}>
          {m.rumus}: {geo.domain} domain ({geo.ligan} ikatan + {geo.bebas} bebas) → {geo.bentukDomain.toLowerCase()}, bentuk {geo.bentuk.toLowerCase()} ({geo.sudut}); {a.polar ? "polar, dipol ikatan tidak saling meniadakan." : adaDipol ? "nonpolar, dipol ikatan saling meniadakan." : "nonpolar, ikatannya hampir tanpa beda keelektronegatifan."}
        </Status>
      </div>

      <div className="mt-3 flex gap-1 rounded-full bg-zinc-800 p-1" role="group" aria-label="Tampilan">
        {([["lewis", "Struktur Lewis"], ["bentuk", "Bentuk VSEPR"]] as const).map(([k, t]) => (
          <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} className={`${simChip} flex-1`}>{t}</button>
        ))}
      </div>
      <p className="mt-2 text-sm text-zinc-400">PEB pusat = (e⁻ valensi − e⁻ ikatan) / 2 = ({ev} − {eIkat}) / 2 = <strong className="text-current">{geo.bebas}</strong>; domain = {geo.ligan} + {geo.bebas} = <strong className="text-current">{geo.domain}</strong></p>
    </Frame>
  );
}
