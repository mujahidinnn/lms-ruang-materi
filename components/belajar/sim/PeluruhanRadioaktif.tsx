/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useRef, useState } from "react";
import Frame, { G, simButton, simChip, simGhost } from "./Frame";
import { Feedback, INKTEXT, MUTED, Readout, range } from "./Parts";
import { useFixedStep } from "./useFixedStep";
import { num } from "../../../lib/sim/angka";
import { ISOTOP, aktivitas, langkah, mulberry32, sisa, teori } from "../../../lib/sim/peluruhan";

const STEP = 0.05; // detik nyata per langkah
const PER_PARUH = 5; // detik nyata per waktu paruh
const MAKS = 6; // waktu paruh
const COLS = 20;

const fmtT = (x: number) => (x >= 1000 ? Math.round(x).toLocaleString("id-ID") : num(x, x >= 100 ? 0 : 2));

export default function PeluruhanRadioaktif({ title }: { title: string }) {
  const [n0, setN0] = useState(200);
  const [iso, setIso] = useState(0);
  const [jalan, setJalan] = useState(false);
  const [seed, setSeed] = useState(1);
  const sim = useRef<{ alive: Uint8Array; rnd: () => number; t: number; hist: [number, number][]; key: string }>(null as never);
  const key = `${n0}-${seed}`;
  if (!sim.current || sim.current.key !== key) sim.current = { alive: new Uint8Array(n0).fill(1), rnd: mulberry32(seed * 9973 + n0), t: 0, hist: [[0, n0]], key };
  const s = sim.current;
  const iv = ISOTOP[iso];
  const redraw = useFixedStep(jalan, STEP, () => {
    s.t += STEP / PER_PARUH;
    langkah(s.alive, s.rnd, STEP / PER_PARUH);
    s.hist.push([s.t, sisa(s.alive)]);
    if (s.t >= MAKS || sisa(s.alive) === 0) { setJalan(false); return false; }
  });
  void redraw;

  const n = sisa(s.alive), tsum = teori(n0, s.t);
  const rows = Math.ceil(n0 / COLS), h = rows * 18;
  const X = (t: number) => 28 + (t / MAKS) * 322, Y = (v: number) => 8 + (1 - v / n0) * 124;
  const kurva = Array.from({ length: 61 }, (_, i) => `${i ? "L" : "M"}${X((i / 60) * MAKS).toFixed(1)} ${Y(teori(n0, (i / 60) * MAKS)).toFixed(1)}`).join("");
  const data = s.hist.map(([t, v], i) => `${i ? "L" : "M"}${X(t).toFixed(1)} ${Y(v).toFixed(1)}`).join("");
  const sel = (i: number) => { setIso(i); };
  const dev = Math.abs(n - tsum);

  return (
    <Frame title={title} hint="Tiap atom meluruh acak; setelah satu waktu paruh sisa atom kira-kira setengahnya, tetapi tidak pernah persis.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox={`0 0 360 ${h}`} role="img" aria-label={`Kisi ${n0} atom induk, ${n} belum meluruh`} className="mx-auto h-auto w-full max-w-sm">
          {Array.from({ length: n0 }, (_, i) => <circle key={i} cx={9 + (i % COLS) * 18} cy={9 + Math.floor(i / COLS) * 18} r="5.5" fill={s.alive[i] ? G : "#2a2c25"} stroke={s.alive[i] ? "none" : "#3b4326"} />)}
        </svg>
        <svg viewBox="0 0 360 160" role="img" aria-label="Grafik sisa atom terhadap waktu dengan kurva teori" className="mt-3 h-auto w-full">
          {[0, 0.5, 1].map((f) => <path key={f} d={`M28 ${Y(n0 * f)}H350`} stroke="#3b4326" strokeWidth="1" />)}
          {Array.from({ length: MAKS + 1 }, (_, k) => <text key={k} x={X(k)} y="150" fontSize="10" textAnchor="middle" fill={MUTED}>{k}</text>)}
          <text x="350" y="160" fontSize="9" textAnchor="end" fill={MUTED}>waktu (T½)</text>
          <text x="2" y={Y(n0) + 4} fontSize="10" fill={MUTED}>{n0}</text>
          <text x="2" y={Y(0) + 4} fontSize="10" fill={MUTED}>0</text>
          <path d={kurva} fill="none" stroke={INKTEXT} strokeWidth="2" strokeDasharray="5 4" opacity="0.8" />
          <path d={data} fill="none" stroke={G} strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
        <p className="text-[11px] text-[#a3ab8f]"><span style={{ color: G }}>━</span> simulasi acak · <span style={{ color: INKTEXT }}>╌</span> teori N₀(½)^(t/T½)</p>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Sisa atom" value={`${n} / ${n0}`} />
          <Readout label="Waktu paruh lewat" value={num(s.t)} />
          <Readout label={`Aktivitas (per ${iv.satuan})`} value={fmtT(aktivitas(n, iv.t))} />
        </div>
        <Feedback>
          {s.t === 0
            ? "Tekan Mulai: tiap atom punya peluang sama untuk meluruh, tak ada yang bisa meramal atom mana yang duluan."
            : `Setelah ${num(s.t)} T½ (${fmtT(s.t * iv.t)} ${iv.satuan}): sisa ${n} atom, teori ${num(tsum, 1)}; selisih ${num(dev, 1)} karena peluruhan acak. Waktu paruh itu statistik, bukan ramalan satu atom.`}
        </Feedback>
      </div>

      <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="Pilih isotop">
        {ISOTOP.map((x, i) => <button key={x.id} type="button" aria-pressed={i === iso} onClick={() => sel(i)} className={`${simChip} bg-zinc-800`}>{x.nama}</button>)}
      </div>
      <p className="mt-1 text-sm text-zinc-400">{iv.nama}: T½ = {fmtT(iv.t)} {iv.satuan}; waktu dipercepat, 1 T½ ≈ {PER_PARUH} detik layar.</p>
      <label className="mt-2 grid gap-1 text-sm font-bold">Jumlah atom induk: {n0}
        <input type="range" min={100} max={400} step={50} value={n0} onChange={(e) => { setJalan(false); setN0(+e.target.value); }} className={range} />
      </label>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={simButton} disabled={s.t >= MAKS || n === 0} onClick={() => setJalan(!jalan)}>{jalan ? "Jeda" : "Mulai"}</button>
        <button type="button" className={simGhost} onClick={() => { setJalan(false); setSeed(seed + 1); }}>Ulangi (acak baru)</button>
      </div>
      <p className="mt-2 text-sm text-zinc-400">A = (ln 2 / T½) × N = (0,693 / {fmtT(iv.t)}) × {n} = <strong className="text-current">{fmtT(aktivitas(n, iv.t))}</strong> peluruhan per {iv.satuan}; N = N₀(½)^(t/T½) = {n0} × (½)^{num(s.t)} = {num(tsum, 1)}</p>
    </Frame>
  );
}
