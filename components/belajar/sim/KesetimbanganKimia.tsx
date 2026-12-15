/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useReducer, useRef, useState } from "react";
import Frame, { G, reducedMotion, simButton, simChip, simGhost } from "./Frame";
import { BLUE, HOT, Readout, Status, range, useFixedLoop } from "./simKit";
import { REAKSI, arah, ekspresiK, k1, k2, kuosien, langkah, setimbang, tetapan, ubahKonsentrasi, ubahVolume } from "../../../lib/sim/kesetimbangan";
import type { Reaksi } from "../../../lib/sim/kesetimbangan";

const DT = 0.02;
const JENDELA = 40; // detik yang tampil di grafik
const WARNA = [G, BLUE, HOT];
const SKALA = 300; // partikel per (mol/L · L)
const POOL = 90;
const STEP = 0.05; // mol/L per klik

type P = { x: number; y: number; vx: number; vy: number };
const lcg = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const pools = (): P[][] => [1, 2, 3].map((k) => {
  const r = lcg(k * 7919);
  return Array.from({ length: POOL }, () => { const a = r() * 6.283, v = 0.25 + r() * 0.3; return { x: r(), y: r(), vx: Math.cos(a) * v, vy: Math.sin(a) * v }; });
});
type Sim = { c: number[]; t: number; n: number; hist: { t: number; c: number[] }[]; gangguan: string; parts: P[][] };
const baru = (r: Reaksi): Sim => ({ c: [...r.awal], t: 0, n: 0, hist: [{ t: 0, c: [...r.awal] }], gangguan: "", parts: pools() });

const g3 = (x: number) => (!isFinite(x) ? "∞" : x === 0 ? "0" : String(Number(x.toPrecision(3))).replace(".", ","));
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const nilaiK = (r: Reaksi, c: number[]) => {
  const sisi = (t: 1 | -1) => r.spesies.map((s, i) => (s.v * t > 0 ? (Math.abs(s.v) > 1 ? `(${g3(c[i])})${String(Math.abs(s.v)).replace(/\d/g, (d) => SUP[+d])}` : g3(c[i])) : "")).filter(Boolean).join(" × ");
  return `${sisi(1)} / ${sisi(-1)}`;
};

export default function KesetimbanganKimia({ title }: { title: string }) {
  const [ri, setRi] = useState(0);
  const r = REAKSI[ri];
  const [T, setT] = useState(r.T[2]);
  const [V, setV] = useState(1);
  const [run, setRun] = useState(false);
  const [, force] = useReducer((q: number) => q + 1, 0);
  const sim = useRef<Sim>(baru(r));
  const Tr = useRef(T), Vr = useRef(V), Rr = useRef(r);
  Tr.current = T; Vr.current = V; Rr.current = r;
  const still = reducedMotion();
  const s = sim.current;

  useFixedLoop(run, DT, () => {
    const q = sim.current, rr = Rr.current;
    q.c = langkah(rr, q.c, Tr.current, DT);
    q.t += DT;
    if (++q.n % 10 === 0) { q.hist.push({ t: q.t, c: q.c }); if (q.hist.length > 400) q.hist.shift(); }
    if (!still) for (const pool of q.parts) for (const p of pool) {
      p.x += p.vx * DT; p.y += p.vy * DT;
      if (p.x < 0 || p.x > 1) { p.vx = -p.vx; p.x = Math.min(1, Math.max(0, p.x)); }
      if (p.y < 0 || p.y > 1) { p.vy = -p.vy; p.y = Math.min(1, Math.max(0, p.y)); }
    }
    return true;
  }, force);

  const ganti = (i: number) => { const n = REAKSI[i]; setRi(i); setT(n.T[2]); setV(1); setRun(false); sim.current = baru(n); };
  const ulang = () => { setT(r.T[2]); setV(1); setRun(false); sim.current = baru(r); };
  const catat = (gangguan: string, c: number[]) => { s.c = c; s.gangguan = gangguan; s.hist.push({ t: s.t, c }); force(); };
  const ubahV = (v: number) => { catat(v < V ? "Volume diperkecil (tekanan naik)" : "Volume diperbesar (tekanan turun)", ubahVolume(s.c, V, v)); setV(v); };
  const ubahT = (t: number) => { catat(t > T ? `Suhu dinaikkan ke ${t} K` : `Suhu diturunkan ke ${t} K`, s.c); setT(t); };
  const ke = () => { s.c = setimbang(r, s.c, T); s.hist.push({ t: s.t, c: s.c }); s.gangguan = ""; force(); };

  const K = tetapan(r, T), Q = kuosien(r, s.c), dir = arah(r, s.c, T);
  const maxC = Math.max(0.1, ...s.hist.flatMap((h) => h.c)) * 1.1;
  const x0 = Math.max(0, s.t - JENDELA);
  const gx = (t: number) => 34 + ((t - x0) / JENDELA) * 278;
  const gy = (c: number) => 108 - (c / maxC) * 98;
  const jalur = (i: number) => s.hist.filter((h) => h.t >= x0).map((h, j) => `${j ? "L" : "M"}${gx(h.t).toFixed(1)} ${gy(h.c[i]).toFixed(1)}`).join("");
  const w = 90 * V;
  const aksi = s.gangguan ? `${s.gangguan}: ` : "";
  const pesan = dir === "setimbang" ? `${aksi}Q = K, tidak ada pergeseran: laju maju sama dengan laju balik (setimbang dinamis).`
    : `${aksi}Q ${dir === "kanan" ? "<" : ">"} K, sistem bergeser ke ${dir} (${dir === "kanan" ? "produk" : "pereaksi"} bertambah) untuk mengurangi gangguan.`;

  return (
    <Frame title={title} hint="Ubah konsentrasi, volume, atau suhu pada sistem setimbang dan lihat Q kembali menuju K (asas Le Chatelier).">
      <div className="mb-3 flex flex-wrap gap-1" role="group" aria-label="Pilih reaksi">
        {REAKSI.map((x, i) => <button key={x.id} type="button" aria-pressed={i === ri} onClick={() => ganti(i)} className={`${simChip} !px-3 bg-zinc-800`}>{x.judul}</button>)}
      </div>

      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 320 130" role="img" aria-label={`Wadah gas ${r.judul} dengan volume ${g3(V)} liter`} className="h-auto w-full">
          <rect x="10" y="10" width={w} height="110" fill="#1a1e12" stroke="#3b4326" strokeWidth="2" />
          <path d={`M${10 + w + 3} 14V116`} stroke="#e8efd6" strokeWidth="6" strokeLinecap="round" />
          <path d={`M${10 + w + 6} 65h${Math.max(10, 200 - w)}`} stroke="#8a9171" strokeWidth="3" strokeLinecap="round" />
          {r.spesies.map((sp, i) => {
            const n = Math.min(POOL, Math.round(s.c[i] * V * SKALA));
            return <g key={sp.nama} fill={WARNA[i]}>{s.parts[i].slice(0, n).map((p, j) => <circle key={j} cx={10 + 4 + p.x * (w - 8)} cy={14 + p.y * 102} r={i === 0 && r.spesies.length === 2 ? 4.4 : 3.2} />)}</g>;
          })}
          {r.spesies.map((sp, i) => (
            <g key={sp.nama} transform={`translate(215 ${24 + i * 20})`}>
              <circle cx="5" cy="-3" r="4" fill={WARNA[i]} />
              <text x="14" fontSize="11" fontWeight="700" fill="#e8efd6">{sp.nama} {g3(s.c[i])} M</text>
            </g>
          ))}
        </svg>

        <svg viewBox="0 0 320 130" role="img" aria-label="Grafik konsentrasi terhadap waktu" className="mt-2 h-auto w-full">
          <path d="M34 10V108H312" fill="none" stroke="#3b4326" strokeWidth="1.5" />
          <text x="30" y="14" fontSize="9" textAnchor="end" fill="#8a9171">{g3(maxC)}</text>
          <text x="30" y="108" fontSize="9" textAnchor="end" fill="#8a9171">0</text>
          <text x="34" y="122" fontSize="9" fill="#8a9171">{g3(x0)}</text>
          <text x="312" y="122" fontSize="9" textAnchor="end" fill="#8a9171">{g3(x0 + JENDELA)} s</text>
          <text x="173" y="126" fontSize="9" textAnchor="middle" fill="#8a9171">waktu</text>
          {r.spesies.map((sp, i) => <path key={sp.nama} d={jalur(i)} fill="none" stroke={WARNA[i]} strokeWidth="2.2" strokeLinejoin="round" />)}
          <text x="316" y="9" fontSize="9" textAnchor="end" fill="#8a9171">[ ] mol/L</text>
        </svg>

        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="K (suhu ini)" value={g3(K)} />
          <Readout label="Q" value={g3(Q)} color={dir === "setimbang" ? G : HOT} />
          <Readout label="Arah" value={dir === "setimbang" ? "⇌ setimbang" : dir === "kanan" ? "→ kanan" : "← kiri"} color={dir === "setimbang" ? G : HOT} />
        </div>
        <Status hot={dir !== "setimbang"}>{pesan}</Status>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {!still && <button type="button" onClick={() => setRun(!run)} className={simButton}>{run ? "Jeda" : "Mulai"}</button>}
        <button type="button" onClick={ke} className={simGhost}>Langsung ke setimbang</button>
        <button type="button" onClick={ulang} className={simGhost}>Ulang</button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {r.spesies.flatMap((sp, i) => [
          <button key={`+${i}`} type="button" onClick={() => catat(`Ditambah ${sp.nama}`, ubahKonsentrasi(s.c, i, STEP))} className={simGhost}>+ {sp.nama}</button>,
          <button key={`-${i}`} type="button" onClick={() => catat(`Dikurangi ${sp.nama}`, ubahKonsentrasi(s.c, i, -STEP))} className={simGhost}>− {sp.nama}</button>,
        ])}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-bold">Suhu: {T} K ({r.dH > 0 ? "endoterm" : "eksoterm"}, ΔH {r.dH > 0 ? "+" : "−"}{Math.abs(r.dH).toString().replace(".", ",")} kJ)
          <input type="range" min={r.T[0]} max={r.T[1]} step={10} value={T} onChange={(e) => ubahT(+e.target.value)} className={range} />
        </label>
        <label className="grid gap-1 text-sm font-bold">Volume: {g3(V)} L
          <input type="range" min={0.5} max={2} step={0.1} value={V} onChange={(e) => ubahV(Math.round(+e.target.value * 10) / 10)} className={range} />
        </label>
      </div>
      <p className="mt-2 text-sm text-zinc-400">
        Kc = {ekspresiK(r)} = <strong className="text-current">{g3(K)}</strong>; Q = {nilaiK(r, s.c)} = <strong className="text-current">{g3(Q)}</strong>. Laju maju = {g3(k1(r, T))}·[pereaksi], laju balik = {g3(k2(r, T))}·[produk].
      </p>
    </Frame>
  );
}
