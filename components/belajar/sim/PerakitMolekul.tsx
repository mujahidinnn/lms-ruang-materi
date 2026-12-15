import { useState } from "react";
import Frame, { G, reducedMotion, simGhost } from "./Frame";
import { Feedback, HOT, INKTEXT, MUTED, Readout } from "./Parts";
import { num } from "../../../lib/sim/num-id";
import { ATOM_PILIHAN, MAKS_ATOM, RESEP, VALENSI, jenisMolekul, mr, rakit, subskrip, umpanBalik, type Hitungan, type Resep } from "../../../lib/sim/molekul";

const WARNA: Record<string, string> = { H: "#f4f4ee", C: "#8b8d81", N: "#7cc4ff", O: "#ff8f6b", Cl: "#b5d36f", Na: "#d9a3ff" };
const RAD: Record<string, number> = { H: 9, C: 13, N: 13, O: 13, Cl: 15, Na: 16 };
const SEL = 90, KOL = 4;

function Atom({ s, x, y, bebas }: { s: string; x: number; y: number; bebas?: boolean }) {
  return (
    <g className={reducedMotion() ? undefined : "sim-pop"} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
      <circle cx={x} cy={y} r={RAD[s]} fill={WARNA[s]} stroke={bebas ? HOT : "#12140d"} strokeWidth={bebas ? 2 : 1.5} strokeDasharray={bebas ? "3 2" : undefined} />
      <text x={x} y={y + 4} textAnchor="middle" fontSize={s.length > 1 ? 10 : 12} fontWeight="800" fill="#12140d">{s}</text>
    </g>
  );
}

function Molekul({ r, cx, cy }: { r: Resep; cx: number; cy: number }) {
  return (
    <g>
      {r.ikatan.map(([i, j, o]) => {
        const a = r.posisi[i], b = r.posisi[j], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
        return Array.from({ length: o }, (_, k) => {
          const off = (k - (o - 1) / 2) * 4.5;
          return <line key={`${i}-${j}-${k}`} x1={cx + a.x + nx * off} y1={cy + a.y + ny * off} x2={cx + b.x + nx * off} y2={cy + b.y + ny * off} stroke={G} strokeWidth="2.5" strokeLinecap="round" />;
        });
      })}
      {r.posisi.map((p, i) => <Atom key={i} s={p.s} x={cx + p.x} y={cy + p.y} />)}
      {r.polar === null && <><text x={cx - 17} y={cy - 22} textAnchor="middle" fontSize="11" fontWeight="800" fill={G}>+</text><text x={cx + 17} y={cy - 22} textAnchor="middle" fontSize="11" fontWeight="800" fill={HOT}>−</text></>}
      <text x={cx} y={cy + 42} textAnchor="middle" fontSize="11" fontWeight="800" fill={INKTEXT}>{subskrip(r.rumus)}</text>
    </g>
  );
}

export default function PerakitMolekul({ title }: { title: string }) {
  const [atom, setAtom] = useState<string[]>([]);
  const hit: Hitungan = {};
  atom.forEach((s) => (hit[s] = (hit[s] ?? 0) + 1));
  const { molekul, bebas } = rakit(hit);
  const fb = umpanBalik(hit);
  const bebasList = Object.entries(bebas).flatMap(([k, n]) => Array<string>(n).fill(k));
  const item = [...molekul.map((m) => ({ m })), ...bebasList.map((s) => ({ s }))];
  const baris = Math.max(1, Math.ceil(item.length / KOL));
  const terakhir = molekul.at(-1);
  const total = Object.keys(bebas).length ? null : mr(hit);

  return (
    <Frame title={title} hint="Ketuk atom untuk menaruhnya di panggung: atom yang valensinya terpenuhi langsung membentuk molekul beserta ikatannya.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox={`0 0 ${SEL * KOL} ${baris * SEL + 8}`} role="img" aria-label={item.length ? `Panggung berisi ${item.length} benda: ${molekul.map((m) => m.nama).join(", ")}${bebasList.length ? `, atom bebas ${bebasList.join(", ")}` : ""}` : "Panggung kosong"} className="h-auto w-full">
          {!item.length && <text x={SEL * KOL / 2} y="52" textAnchor="middle" fontSize="12" fill={MUTED}>Panggung kosong</text>}
          {item.map((it, i) => {
            const cx = (i % KOL) * SEL + SEL / 2, cy = Math.floor(i / KOL) * SEL + SEL / 2 - 6;
            return "m" in it ? <Molekul key={i} r={it.m} cx={cx} cy={cy} /> : <g key={i}><Atom s={it.s} x={cx} y={cy} bebas /><text x={cx} y={cy + 42} textAnchor="middle" fontSize="10" fill={HOT}>butuh {VALENSI[it.s]} ikatan</text></g>;
          })}
        </svg>

        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Rumus" value={terakhir ? subskrip(terakhir.rumus) : "—"} />
          <Readout label="Mr" value={total === null || !atom.length ? "—" : num(total, 3)} />
          <Readout label="Atom" value={`${atom.length}/${MAKS_ATOM}`} />
        </div>
        {terakhir && (
          <dl className="mt-2 grid grid-cols-2 gap-2 rounded-xl bg-[#1d2213] p-3 text-sm">
            <div><dt className="text-[11px] text-[#a3ab8f]">Jenis ikatan</dt><dd className="font-bold">{jenisMolekul(terakhir)}</dd></div>
            <div><dt className="text-[11px] text-[#a3ab8f]">Bentuk molekul</dt><dd className="font-bold">{terakhir.bentuk}</dd></div>
            <div className="col-span-2"><dt className="text-[11px] text-[#a3ab8f]">Zat</dt><dd className="font-bold">{terakhir.nama}{terakhir.polar === null ? " (senyawa ion)" : terakhir.polar ? " (molekul polar)" : " (molekul nonpolar)"}</dd></div>
          </dl>
        )}
        <Feedback tone={fb.nada}>{fb.teks}</Feedback>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Tambah atom">
        {ATOM_PILIHAN.map((s) => (
          <button key={s} type="button" disabled={atom.length >= MAKS_ATOM} onClick={() => setAtom((a) => [...a, s])} aria-label={`Tambah atom ${s}, valensi ${VALENSI[s]}`}
            className="inline-flex min-h-11 min-w-14 items-center justify-center gap-1 rounded-full border-2 border-noir px-4 text-base font-extrabold text-[#12140d] disabled:opacity-40" style={{ background: WARNA[s] }}>
            {s}<span className="text-[10px] font-bold">v{VALENSI[s]}</span>
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={simGhost} disabled={!atom.length} onClick={() => setAtom((a) => a.slice(0, -1))}>Urungkan</button>
        <button type="button" className={simGhost} disabled={!atom.length} onClick={() => setAtom([])}>Kosongkan</button>
      </div>
      <p className="mt-3 text-xs font-bold text-zinc-400">Contoh resep (ketuk untuk memuat atomnya)</p>
      <div className="mt-1 flex flex-wrap gap-2">
        {RESEP.map((r) => (
          <button key={r.id} type="button" className={`${simGhost} px-3`} onClick={() => setAtom(r.posisi.map((p) => p.s))}>{subskrip(r.rumus)}</button>
        ))}
      </div>
    </Frame>
  );
}
