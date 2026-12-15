/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useRef, useState } from "react";
import Frame, { G, reducedMotion, simButton, simChip, simGhost } from "./Frame";
import { Feedback, HOT, MUTED, Readout, range } from "./Parts";
import { useFixedStep } from "./useFixedStep";
import { num } from "../../../lib/sim/num-id";
import { DT, H, R, T_AWAL, W, awal, langkah, produk, type Parameter } from "../../../lib/sim/laju";

const BLUE = "#7dd3fc";
const TMAX = 40; // detik simulasi
const GW = 316, GH = 100;

export default function LajuReaksi({ title }: { title: string }) {
  const [par, setPar] = useState<Parameter>({ suhu: 300, jumlah: 20, katalis: false, seed: 11 });
  const [jalan, setJalan] = useState(() => !reducedMotion());
  const [selesai, setSelesai] = useState(false);
  const sim = useRef(awal(par));
  const s = sim.current;

  useFixedStep(jalan && !selesai, DT, () => {
    // Kecepatan 2x: 2 langkah per tik agar reaksi terlihat dalam waktu wajar.
    langkah(sim.current); langkah(sim.current);
    if (sim.current.t >= TMAX) { setSelesai(true); return false; }
  });

  const ubah = (p: Partial<Parameter>) => {
    const n = { ...par, ...p };
    setPar(n); sim.current = awal(n); setSelesai(false);
  };
  const ulang = () => { sim.current = awal(par); setSelesai(false); };

  const c = produk(s);
  const a = s.p.filter((q) => q.jenis === "A").length;
  const acuan = s.riwayat.find((r) => r.t >= T_AWAL - 1e-9);
  const laju = acuan ? acuan.c / acuan.t : null;
  const persen = Math.round((c / par.jumlah) * 100);
  const pesan = s.t < T_AWAL ? `Mengukur laju awal selama ${num(T_AWAL, 0)} detik pertama…`
    : `Suhu ${par.suhu} K${par.katalis ? " dengan katalis (Ea turun)" : ""}: ${persen}% reaktan sudah menjadi produk; hanya tumbukan berenergi ≥ Ea yang bereaksi.`;
  const sx = (t: number) => 28 + (t / TMAX) * GW;
  const sy = (n: number) => 8 + GH - (n / par.jumlah) * GH;
  const garis = (f: (r: { a: number; c: number }) => number) => s.riwayat.map((r, i) => `${i ? "L" : "M"}${sx(r.t).toFixed(1)} ${sy(f(r)).toFixed(1)}`).join("");

  return (
    <Frame title={title} hint="Naikkan suhu, jumlah partikel, atau tambahkan katalis dan amati seberapa cepat A + B menjadi produk.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Kotak berisi ${a} partikel A, ${s.p.filter((q) => q.jenis === "B").length} partikel B, dan ${c} produk`} className="h-auto w-full rounded-lg border border-[#3b4326]">
          {s.p.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={R} fill={q.jenis === "A" ? G : q.jenis === "B" ? BLUE : HOT} />)}
        </svg>
        <div className="mt-1 flex flex-wrap gap-x-4 text-[11px]" style={{ color: MUTED }}>
          <span><b style={{ color: G }}>●</b> A</span><span><b style={{ color: BLUE }}>●</b> B</span><span><b style={{ color: HOT }}>●</b> Produk C</span>
        </div>

        <svg viewBox="0 0 360 134" role="img" aria-label={`Grafik jumlah reaktan A (${a}) dan produk (${c}) terhadap waktu`} className="mt-2 h-auto w-full">
          <path d={`M28 8V${8 + GH}H${28 + GW}`} fill="none" stroke="#3b4326" strokeWidth="1.5" />
          <path d={garis((r) => r.a)} fill="none" stroke={G} strokeWidth="2.5" strokeLinejoin="round" />
          <path d={garis((r) => r.c)} fill="none" stroke={HOT} strokeWidth="2.5" strokeLinejoin="round" />
          <text x="26" y="14" fontSize="10" fill={MUTED} textAnchor="end">{par.jumlah}</text>
          <text x="26" y={8 + GH} fontSize="10" fill={MUTED} textAnchor="end">0</text>
          <text x={28 + GW} y="128" fontSize="10" fill={MUTED} textAnchor="end">waktu (s) · A hijau, produk oranye</text>
        </svg>

        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Waktu" value={`${num(s.t, 1)} s`} />
          <Readout label="Reaktan A / produk" value={`${a} / ${c}`} />
          <Readout label="Laju awal" value={laju === null ? "…" : `${num(laju, 2)} /s`} />
        </div>
        <Feedback>{pesan}</Feedback>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button className={simButton} onClick={() => setJalan((j) => !j)} disabled={selesai}>{jalan && !selesai ? "Jeda" : "Jalankan"}</button>
        <button className={simGhost} onClick={ulang}>Ulang</button>
        <button className={`${simChip} bg-zinc-800`} aria-pressed={par.katalis} onClick={() => ubah({ katalis: !par.katalis })}>Katalis {par.katalis ? "aktif" : "mati"}</button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-bold">Suhu: {par.suhu} K
          <input type="range" min={280} max={600} step={20} value={par.suhu} onChange={(e) => ubah({ suhu: +e.target.value })} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Konsentrasi (partikel A = B): {par.jumlah}
          <input type="range" min={5} max={40} step={5} value={par.jumlah} onChange={(e) => ubah({ jumlah: +e.target.value })} className={range} />
        </label>
      </div>
      <p className="mt-2 text-sm text-zinc-400">
        Laju awal = Δproduk / Δt = {acuan ? `${acuan.c} / ${num(acuan.t, 0)} s = ${num(laju ?? 0, 2)} partikel/s` : `… / ${num(T_AWAL, 0)} s`}; reaksi terjadi bila Ek ≥ Ea{par.katalis ? " (Ea dikurangi separuh oleh katalis)" : ""}.
      </p>
    </Frame>
  );
}
