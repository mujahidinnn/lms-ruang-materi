import { useState } from "react";
import Frame, { G, simChip } from "./Frame";
import { Feedback, HOT, MUTED, Readout } from "./Parts";
import { num } from "../../../lib/sim/num-id";
import { NA, analisis, konversi, vMolar, type Besaran, type Kondisi } from "../../../lib/sim/mol";

const CONTOH = ["H2O", "NaCl", "Ca(OH)2", "C6H12O6"];
const SUP = (s: string) => s.replace(/[-\d]/g, (c) => (c === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[+c]));
const sains = (x: number) => {
  if (!x) return "0";
  const e = Math.floor(Math.log10(x) + 1e-9);
  return `${num(x / 10 ** e, 3)}×10${SUP(String(e))}`;
};
const KOLOM: { id: Besaran; label: string; satuan: string }[] = [
  { id: "massa", label: "Massa", satuan: "g" },
  { id: "mol", label: "Mol", satuan: "mol" },
  { id: "partikel", label: "Jumlah partikel", satuan: "partikel" },
  { id: "volume", label: "Volume gas", satuan: "L" },
];
const field = "min-h-11 w-full rounded-xl border-2 border-noir bg-zinc-800 px-3 text-base font-bold disabled:opacity-40";
const parse = (t: string) => { const x = Number(t.replace(/\s/g, "").replace(",", ".")); return t.trim() && Number.isFinite(x) && x >= 0 ? x : null; };

export default function KalkulatorMol({ title }: { title: string }) {
  const [rumus, setRumus] = useState("H2O");
  const [dari, setDari] = useState<Besaran>("massa");
  const [teks, setTeks] = useState("18");
  const [kond, setKond] = useState<Kondisi>("STP");
  const a = analisis(rumus);
  const x = parse(teks);
  const v = a.ok && x !== null ? konversi(dari, x, a.mr, kond) : null;

  const tampil = (id: Besaran): string => {
    if (id === dari) return teks;
    if (!v) return "";
    return id === "partikel" ? sains(v.partikel) : num(v[id], 4);
  };
  const sunting = (id: Besaran, t: string) => { setDari(id); setTeks(t); };

  const susun = a.ok ? a.atom.map(([, n, ar]) => `${n} × ${num(ar, 3)}`).join(" + ") : "";
  const n = v?.mol ?? 0;
  const baris = [
    { k: Math.min(20, Math.floor(n + 1e-9)), size: 18, label: "1 mol" },
    { k: Math.floor(n * 10 + 1e-9) % 10, size: 11, label: "0,1 mol" },
    { k: Math.floor(n * 100 + 1e-9) % 10, size: 6, label: "0,01 mol" },
  ];
  const pesan = !a.ok ? a.galat : x === null ? "Isi satu kolom dengan angka (boleh koma), kolom lain ikut terhitung."
    : v ? `${num(v.massa, 3)} g ${rumus.trim()} setara ${num(v.mol, 3)} mol, yaitu ${sains(v.partikel)} partikel.` : "";

  return (
    <Frame title={title} hint="Ketik rumus kimia lalu ubah salah satu besaran; massa, mol, partikel, dan volume gas saling mengikuti.">
      <div className="sim-stage p-3 sm:p-4">
        <label className="grid gap-1 text-sm font-bold" htmlFor="mol-rumus">Rumus kimia
          <input id="mol-rumus" className={field} value={rumus} onChange={(e) => setRumus(e.target.value)} autoCapitalize="off" spellCheck={false} aria-invalid={!a.ok} />
        </label>
        <div className="mt-1 flex flex-wrap gap-1" role="group" aria-label="Contoh rumus">
          {CONTOH.map((c) => <button key={c} className={`${simChip} bg-zinc-800`} aria-pressed={rumus === c} onClick={() => setRumus(c)}>{c}</button>)}
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {KOLOM.map((k) => (
            <label key={k.id} className="grid gap-1 text-sm font-bold">{k.label} ({k.satuan})
              <input className={field} inputMode="decimal" disabled={!a.ok} value={tampil(k.id)} onChange={(e) => sunting(k.id, e.target.value)} aria-invalid={dari === k.id && x === null} />
            </label>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Kondisi gas">
          <button className={`${simChip} bg-zinc-800`} aria-pressed={kond === "STP"} onClick={() => setKond("STP")}>STP (0 °C, 1 atm)</button>
          <button className={`${simChip} bg-zinc-800`} aria-pressed={kond === "RTP"} onClick={() => setKond("RTP")}>RTP (25 °C, 1 atm)</button>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <Readout label="Mr" value={a.ok ? num(a.mr, 3) : "—"} hot={!a.ok} />
          <Readout label="Mol" value={v ? num(v.mol, 3) : "—"} />
          <Readout label={`Vm ${kond}`} value={`${num(vMolar(kond), 3)} L/mol`} />
        </div>
        <Feedback tone={a.ok ? "info" : "hot"}>{pesan}</Feedback>

        <div className="mt-3 grid gap-1" aria-label="Visual tumpukan mol" role="img">
          {baris.map((b) => (
            <div key={b.label} className="flex items-center gap-2">
              <span className="w-16 shrink-0 text-[11px]" style={{ color: MUTED }}>{b.label}</span>
              <div className="flex min-h-5 flex-wrap gap-0.5">
                {Array.from({ length: b.k }, (_, i) => <span key={i} className="sim-pop rounded-sm" style={{ width: b.size, height: b.size, background: b.label === "1 mol" ? G : b.label === "0,1 mol" ? "#96bb45" : HOT }} />)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {a.ok && (
        <div className="mt-3 text-sm text-zinc-400">
          <p>Mr {rumus.trim()} = {susun} = <strong className="text-current">{num(a.mr, 3)}</strong> g/mol</p>
          {v && <p className="mt-1">n = m / Mr = {num(v.massa, 3)} / {num(a.mr, 3)} = <strong className="text-current">{num(v.mol, 3)} mol</strong>; N = n × N<sub>A</sub> = {num(v.mol, 3)} × {sains(NA)}; V = n × {num(vMolar(kond), 3)} L/mol = {num(v.volume, 3)} L (anggap gas ideal)</p>}
        </div>
      )}
    </Frame>
  );
}
