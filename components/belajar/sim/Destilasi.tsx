/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useReducer, useRef, useState } from "react";
import Frame, { G, INK, reducedMotion, simButton, simChip, simGhost } from "./Frame";
import { BLUE, HOT, Readout, Status, range, useFixedLoop } from "./simKit";
import { num } from "../../../lib/sim/angka";
import {
  FRAKSI_MINYAK, PORI, SAMPEL, TD_AIR, TD_ETANOL, ZAT_SARING, jarakZat, komposisiUap, langkah, mulai, pAir, pEtanol, penguapan, persenEtanolDistilat,
  rf, tekananCampuran, terkumpul, tertahan, titikDidihLabu, volumeDistilat,
} from "../../../lib/sim/destilasi";
import type { Campuran, Distilasi as D } from "../../../lib/sim/destilasi";

const DT = 0.05;
const MIX: { id: Campuran; nama: string }[] = [{ id: "etanol", nama: "Etanol–air" }, { id: "garam", nama: "Garam–air" }, { id: "minyak", nama: "Minyak bumi" }];
const TABS = [["dist", "Distilasi"], ["filtrasi", "Filtrasi"], ["uap", "Penguapan"], ["krom", "Kromatografi"]] as const;
const g1 = (x: number) => num(x, 1);
const P0 = (x: number) => num(x * 100, 0);

export default function Destilasi({ title }: { title: string }) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("dist");
  return (
    <Frame title={title} hint="Pilih metode pemisahan, lalu atur campuran dan pemanasnya untuk melihat zat mana yang terpisah lebih dulu.">
      <div className="mb-3 grid grid-cols-2 gap-1 rounded-2xl bg-zinc-800 p-1 sm:grid-cols-4" role="group" aria-label="Metode pemisahan">
        {TABS.map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={simChip}>{l}</button>)}
      </div>
      {tab === "dist" ? <Distilasi /> : tab === "filtrasi" ? <Filtrasi /> : tab === "uap" ? <Penguapan /> : <Kromatografi />}
    </Frame>
  );
}

function Distilasi() {
  const [mix, setMix] = useState<Campuran>("etanol");
  const [pe, setPe] = useState(40);
  const [daya, setDaya] = useState(0.7);
  const [run, setRun] = useState(false);
  const [, force] = useReducer((q: number) => q + 1, 0);
  const d = useRef<D>(mulai("etanol", 40));
  const hist = useRef<{ v: number; T: number }[]>([{ v: 0, T: 25 }]);
  const n = useRef(0), dayaR = useRef(daya);
  dayaR.current = daya;
  const still = reducedMotion();

  const reset = (m = mix, p = pe) => { d.current = mulai(m, p); hist.current = [{ v: 0, T: 25 }]; n.current = 0; setRun(false); force(); };
  const maju = () => {
    langkah(d.current, DT, dayaR.current);
    if (++n.current % 4 === 0 || d.current.selesai) hist.current.push({ v: volumeDistilat(d.current), T: d.current.T });
    return !d.current.selesai;
  };
  useFixedLoop(run && !still, DT, () => { const ok = maju(); if (!ok) setRun(false); return ok; }, force, 2);
  const loncat = () => { for (let i = 0; i < 200; i++) maju(); force(); };

  const s = d.current;
  const tb = titikDidihLabu(s), mendidih = s.T >= tb - 0.05 && daya > 0 && !s.selesai && (s.T > 30);
  const vol = volumeDistilat(s);
  const x = s.mix === "etanol" ? s.a / (s.a + s.b) : 0, y = komposisiUap(s);
  const fr = terkumpul(s);
  const XMAX = mix === "minyak" ? 70 : 100, YMAX = mix === "etanol" ? 105 : mix === "garam" ? 110 : 410;
  const hx = (v: number) => 34 + (v / XMAX) * 278, hy = (T: number) => 108 - ((T - 20) / (YMAX - 20)) * 98;
  const h = [...hist.current, { v: vol, T: s.T }];
  const rest = s.mix === "etanol" ? Math.max(0, 1 - vol / 100) : s.mix === "garam" ? s.a / 100 : 1 - vol / 100;
  const lvl = Math.max(0.08, rest) * 40;
  const lastFr = fr.reduce((k, v, i) => (v > 0 ? i : k), -1);
  const pesan = s.selesai ? (s.mix === "etanol" ? `Selesai: labu tinggal air, suhu mendekati ${TD_AIR} °C dan distilat terakhir hampir tanpa etanol.` : s.mix === "garam" ? "Air hampir habis, garam mulai mengkristal di labu; distilat tetap air murni." : "Suhu maksimum tercapai; residu (aspal, lilin, pelumas) tertinggal di labu.")
    : s.T <= 25.01 && vol === 0 ? "Atur api lalu tekan Mulai untuk memanaskan."
    : !mendidih && s.mix !== "minyak" ? `Memanaskan: ${g1(s.T)} °C menuju titik didih campuran ${g1(tb)} °C.`
    : s.mix === "etanol" ? `Mendidih pada ${g1(s.T)} °C: uap ${P0(y)}% mol etanol padahal cairan hanya ${P0(x)}%, karena etanol (titik didih ${num(TD_ETANOL, 2)} °C) lebih mudah menguap.`
    : s.mix === "garam" ? `Hanya air yang menguap dan garam tertinggal, jadi distilat air murni dan titik didih larutan naik (${g1(s.T)} °C).`
    : lastFr < 0 ? `Memanaskan minyak mentah: ${g1(s.T)} °C, belum ada fraksi yang menguap.` : `Pada ${g1(s.T)} °C terkumpul sampai ${FRAKSI_MINYAK[lastFr].nama.split(" (")[0].toLowerCase()}: komponen bertitik didih rendah keluar lebih dulu.`;
  const rumus = s.mix === "etanol" ? `P = xE·P°E + xA·P°A = ${num(x, 2)} × ${num(pEtanol(s.T), 0)} + ${num(1 - x, 2)} × ${num(pAir(s.T), 0)} = ${num(tekananCampuran(x, s.T), 0)} mmHg (mendidih saat P = 760 mmHg)`
    : s.mix === "garam" ? `ΔTb = i·Kb·m = 2 × 0,512 × ${num((s.b / 58.44) / (s.a / 1000), 2)} = ${num(tb - 100, 2)} °C, jadi Tb = ${num(tb, 2)} °C`
    : "Rentang didih fraksi (perkiraan): gas < 40 °C, bensin 40–180 °C, kerosin 180–260 °C, solar 260–350 °C, residu > 350 °C.";
  const gelas = FRAKSI_MINYAK.map((f, i) => ({ f, tinggi: fr[i] * 44 }));
  let acc = 0;

  return (
    <>
      <div className="mb-3 flex flex-wrap gap-1" role="group" aria-label="Campuran">
        {MIX.map((m) => <button key={m.id} type="button" aria-pressed={mix === m.id} onClick={() => { setMix(m.id); reset(m.id); }} className={`${simChip} !px-3 bg-zinc-800`}>{m.nama}</button>)}
      </div>
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 320 170" role="img" aria-label={`Distilasi ${MIX.find((m) => m.id === mix)!.nama}, suhu ${g1(s.T)} derajat Celsius, distilat ${g1(vol)} mililiter`} className="h-auto w-full">
          <defs><clipPath id="dst-labu"><circle cx="62" cy="116" r="34" /></clipPath></defs>
          {/* api */}
          {daya > 0 && <path d={`M62 ${160 - 6 - daya * 14}c-8 8-10 14-4 ${6 + daya * 14}h8c6-${6 + daya * 14} 4-${6 + daya * 14}-4-${6 + daya * 14}z`} fill={HOT} opacity="0.9" className="sim-blink" />}
          <path d="M40 160h44" stroke="#8a9171" strokeWidth="4" strokeLinecap="round" />
          {/* labu */}
          <rect x="52" y="52" width="20" height="36" fill="none" stroke="#e8efd6" strokeWidth="2.5" />
          <circle cx="62" cy="116" r="34" fill="none" stroke="#e8efd6" strokeWidth="2.5" />
          <rect x="26" y={150 - lvl} width="72" height={lvl} fill={mix === "minyak" ? "#3a2c1c" : BLUE} opacity={mix === "minyak" ? 0.95 : 0.45} clipPath="url(#dst-labu)" />
          {mendidih && [0, 1, 2].map((k) => <circle key={k} cx={50 + k * 12} cy={140 - k * 4} r="2.5" fill="#e8efd6" opacity="0.7" className="sim-blink" />)}
          {/* termometer */}
          <path d="M66 30V104" stroke={HOT} strokeWidth="3" strokeLinecap="round" />
          <circle cx="66" cy="106" r="4" fill={HOT} />
          <text x="78" y="34" fontSize="11" fontWeight="800" fill={G}>{g1(s.T)} °C</text>
          {/* pipa dan kondensor */}
          <path d="M72 58L120 58L226 112" fill="none" stroke="#e8efd6" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M120 66L216 118" stroke={BLUE} strokeWidth="12" opacity="0.28" strokeLinecap="round" />
          <path d="M84 58H120L226 112" fill="none" stroke={G} strokeWidth="2" strokeDasharray="5 5" opacity={mendidih ? 0.9 : 0.15} className={mendidih ? "sim-flow" : undefined} />
          <text x="150" y="62" fontSize="9" fill="#a3ab8f">kondensor (air dingin)</text>
          {mendidih && !still && <circle cx="228" cy="118" r="2.6" fill={BLUE} className="sim-blink" />}
          {/* penampung */}
          <path d="M214 124V166H288V124" fill="none" stroke="#e8efd6" strokeWidth="2.5" strokeLinejoin="round" />
          {mix === "minyak" ? gelas.map(({ f, tinggi }) => { acc += tinggi; return <rect key={f.nama} x="216" y={164 - acc} width="70" height={tinggi} fill={f.warna} opacity="0.85" />; })
            : <rect x="216" y={164 - Math.min(40, (vol / 100) * 40)} width="70" height={Math.min(40, (vol / 100) * 40)} fill={mix === "etanol" ? "#a7f3d0" : BLUE} opacity="0.6" />}
          <text x="250" y="144" fontSize="9" textAnchor="middle" fill="#a3ab8f">penampung</text>
        </svg>
        <svg viewBox="0 0 320 130" role="img" aria-label="Grafik suhu terhadap volume distilat" className="mt-2 h-auto w-full">
          <path d="M34 10V108H312" fill="none" stroke="#3b4326" strokeWidth="1.5" />
          <text x="30" y="14" fontSize="9" textAnchor="end" fill="#8a9171">{YMAX}</text>
          <text x="30" y="108" fontSize="9" textAnchor="end" fill="#8a9171">20</text>
          <text x="34" y="122" fontSize="9" fill="#8a9171">0</text>
          <text x="312" y="122" fontSize="9" textAnchor="end" fill="#8a9171">{XMAX} mL</text>
          <text x="173" y="126" fontSize="9" textAnchor="middle" fill="#8a9171">volume distilat</text>
          <text x="316" y="9" fontSize="9" textAnchor="end" fill="#8a9171">suhu °C</text>
          <path d={h.map((p, i) => `${i ? "L" : "M"}${hx(p.v).toFixed(1)} ${hy(p.T).toFixed(1)}`).join("")} fill="none" stroke={G} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx={hx(vol)} cy={hy(s.T)} r="3.5" fill={HOT} />
        </svg>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Suhu" value={`${g1(s.T)} °C`} />
          <Readout label="Distilat" value={`${g1(vol)} mL`} />
          <Readout label={s.mix === "etanol" ? "Etanol distilat" : s.mix === "garam" ? "Garam distilat" : "Fraksi"} value={s.mix === "etanol" ? `${num(persenEtanolDistilat(s), 0)}%` : s.mix === "garam" ? "0%" : `${fr.filter((v, i) => v >= FRAKSI_MINYAK[i].bagian - 1e-9).length}/4`} />
        </div>
        <Status hot={mendidih}>{pesan}</Status>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-bold">Api pemanas: {num(daya * 100, 0)}%
          <input type="range" min={0} max={1} step={0.05} value={daya} onChange={(e) => setDaya(+e.target.value)} className={range} />
        </label>
        {mix === "etanol" && (
          <label className="grid gap-1 text-sm font-bold">Etanol awal: {pe}% volume
            <input type="range" min={10} max={70} step={10} value={pe} onChange={(e) => { setPe(+e.target.value); reset("etanol", +e.target.value); }} className={range} />
          </label>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {!still && <button type="button" disabled={s.selesai} onClick={() => setRun(!run)} className={simButton}>{run ? "Jeda" : "Mulai"}</button>}
        <button type="button" disabled={s.selesai} onClick={loncat} className={simGhost}>Maju 10 detik</button>
        <button type="button" onClick={() => reset()} className={simGhost}>Ulang</button>
      </div>
      <p className="mt-2 text-sm text-zinc-400">{rumus}</p>
      {mix === "etanol" && <p className="mt-1 text-xs text-zinc-500">Model campuran ideal (hukum Raoult); campuran etanol–air nyata membentuk azeotrop ±96% sehingga tidak bisa dimurnikan penuh dengan distilasi biasa.</p>}
    </>
  );
}

function Filtrasi() {
  const [zi, setZi] = useState(0);
  const [pi, setPi] = useState(1);
  const [sudah, setSudah] = useState(false);
  const z = ZAT_SARING[zi], p = PORI[pi], tahan = tertahan(z.um, p.um);
  const titik = Array.from({ length: 16 }, (_, k) => ({ x: 112 + (k % 8) * 12 + (k > 7 ? 6 : 0), y: 42 + Math.floor(k / 8) * 11 }));
  const um = (x: number) => String(x).replace(".", ",");
  return (
    <>
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 320 190" role="img" aria-label={`Penyaringan ${z.nama} dengan ${p.nama}`} className="h-auto w-full">
          <path d="M90 28H230L172 100V112H148V100Z" fill="none" stroke="#e8efd6" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M104 34L160 96L216 34" fill="none" stroke="#bfc0b5" strokeWidth="2" strokeDasharray="4 3" />
          {!sudah && <path d="M104 34H216L160 96Z" fill={BLUE} opacity="0.25" />}
          {titik.map((t, i) => (!sudah ? <circle key={i} cx={t.x} cy={t.y} r="3" fill={z.um < 1 ? BLUE : "#e8efd6"} /> : tahan ? <circle key={i} cx={140 + (i % 8) * 5.5} cy={88 - Math.floor(i / 8) * 4} r="3" fill="#e8efd6" /> : null))}
          <path d="M70 128V176H250V128" fill="none" stroke="#e8efd6" strokeWidth="2.5" strokeLinejoin="round" />
          {sudah && <rect x="72" y="150" width="176" height="26" fill={BLUE} opacity="0.35" />}
          {sudah && !tahan && titik.map((t, i) => <circle key={i} cx={90 + (i % 8) * 19} cy={158 + Math.floor(i / 8) * 11} r="3" fill={z.um < 1 ? BLUE : "#e8efd6"} />)}
          {sudah && <path d="M160 112V146" stroke={BLUE} strokeWidth="2.5" strokeDasharray="3 4" className="sim-flow" />}
          <text x="236" y="52" fontSize="10" fill="#a3ab8f">kertas saring</text>
          <text x="160" y="186" fontSize="10" textAnchor="middle" fill="#a3ab8f">filtrat</text>
        </svg>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Partikel" value={`${um(z.um)} µm`} />
          <Readout label="Pori" value={`${um(p.um)} µm`} />
          <Readout label="Hasil" value={!sudah ? "—" : tahan ? "Tersaring" : "Lolos"} color={sudah && !tahan ? HOT : G} />
        </div>
        <Status hot={sudah && !tahan}>{sudah ? (tahan ? `${z.nama} (${um(z.um)} µm) lebih besar daripada pori ${um(p.um)} µm, jadi tertahan sebagai residu dan filtrat berupa air jernih.` : `${z.nama} (${um(z.um)} µm) lebih kecil daripada pori ${um(p.um)} µm, jadi ikut lolos ke filtrat: filtrasi tidak memisahkannya.`) : "Pilih zat dan kertas saring, lalu tekan Saring."}</Status>
      </div>
      <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="Zat">{ZAT_SARING.map((x, i) => <button key={x.nama} type="button" aria-pressed={zi === i} onClick={() => { setZi(i); setSudah(false); }} className={`${simChip} !px-3 bg-zinc-800`}>{x.nama} dalam air</button>)}</div>
      <div className="mt-1 flex flex-wrap gap-1" role="group" aria-label="Penyaring">{PORI.map((x, i) => <button key={x.nama} type="button" aria-pressed={pi === i} onClick={() => { setPi(i); setSudah(false); }} className={`${simChip} !px-3 bg-zinc-800`}>{x.nama}</button>)}</div>
      <div className="mt-3 flex gap-2"><button type="button" onClick={() => setSudah(true)} className={simButton}>Saring</button><button type="button" onClick={() => setSudah(false)} className={simGhost}>Ulang</button></div>
      <p className="mt-2 text-sm text-zinc-400">Tertahan bila ukuran partikel &gt; ukuran pori: {um(z.um)} µm &gt; {um(p.um)} µm → <strong className="text-current">{tahan ? "ya" : "tidak"}</strong></p>
    </>
  );
}

function Penguapan() {
  const [f, setF] = useState(0);
  const GARAM = 10, AIR = 50;
  const r = penguapan(GARAM, AIR, f);
  const still = reducedMotion();
  const kristal = Math.round(r.kristal * 2);
  return (
    <>
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 320 160" role="img" aria-label={`Penguapan larutan garam: air tersisa ${num(r.air, 1)} mililiter, kristal ${num(r.kristal, 1)} gram`} className="h-auto w-full">
          <path d="M90 78Q160 150 230 78Z" fill="#191a16" stroke="#e8efd6" strokeWidth="2.5" strokeLinejoin="round" />
          <clipPath id="ev-cawan"><path d="M92 80Q160 148 228 80Z" /></clipPath>
          <rect x="90" y={150 - (r.air / AIR) * 52} width="140" height="80" fill={BLUE} opacity="0.4" clipPath="url(#ev-cawan)" />
          {Array.from({ length: kristal }, (_, k) => <rect key={k} x={134 + (k % 9) * 6 + (Math.floor(k / 9) % 2) * 3} y={124 - Math.floor(k / 9) * 5 - Math.abs(4 - (k % 9)) * 0.8} width="5" height="5" fill="#f4f7ea" />)}
          {f > 0 && f < 1 && !still && [130, 160, 190].map((x) => <path key={x} d={`M${x} 64c-5-6 5-9 0-16`} fill="none" stroke="#a3ab8f" strokeWidth="2" strokeLinecap="round" className="sim-blink" />)}
          <path d="M120 150h80M130 150l-14 10M190 150l14 10" stroke="#8a9171" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="160" cy="154" rx="14" ry="6" fill={HOT} opacity={f < 1 ? 0.9 : 0.2} className={f < 1 ? "sim-blink" : undefined} />
          <text x="160" y="16" fontSize="10" textAnchor="middle" fill="#a3ab8f">cawan penguapan</text>
        </svg>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Air tersisa" value={`${num(r.air, 1)} mL`} />
          <Readout label="Kristal garam" value={`${num(r.kristal, 1)} g`} />
          <Readout label="Menguap" value={`${num(f * 100, 0)}%`} />
        </div>
        <Status>{r.kristal > 0 ? `Larutan sudah jenuh dan air tinggal ${num(r.air, 1)} mL, sehingga ${num(r.kristal, 1)} g garam mengkristal; air yang menguap tidak ikut mengendapkan zat lain.` : "Garam masih larut seluruhnya karena air yang tersisa cukup untuk melarutkannya; air terus menguap."}</Status>
      </div>
      <label className="mt-4 grid gap-1 text-sm font-bold">Lama pemanasan: {num(f * 100, 0)}% air menguap
        <input type="range" min={0} max={1} step={0.01} value={f} onChange={(e) => setF(+e.target.value)} className={range} />
      </label>
      <p className="mt-2 text-sm text-zinc-400">Kristal = garam − kelarutan × air sisa = {GARAM} − 0,36 × {num(r.air, 1)} = <strong className="text-current">{num(r.kristal, 1)} g</strong> (kelarutan NaCl sekitar 36 g per 100 g air)</p>
    </>
  );
}

function Kromatografi() {
  const [si, setSi] = useState(0);
  const [d, setD] = useState(6);
  const s = SAMPEL[si], K = 15, Y0 = 140;
  return (
    <>
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 320 170" role="img" aria-label={`Kromatografi kertas ${s.nama}, pelarut naik ${num(d, 1)} sentimeter`} className="h-auto w-full">
          <rect x="100" y="10" width="120" height="150" fill="#e8efd6" opacity="0.92" />
          <rect x="100" y={Y0 - d * K} width="120" height={160 - Y0 + d * K} fill={BLUE} opacity="0.18" />
          <path d={`M100 ${Y0}H220`} stroke="#555" strokeWidth="1.2" />
          <path d={`M100 ${Y0 - d * K}H220`} stroke={BLUE} strokeWidth="1.8" strokeDasharray="5 3" />
          <text x="96" y={Y0 + 3} fontSize="9" textAnchor="end" fill="#a3ab8f">garis awal</text>
          <text x="96" y={Y0 - d * K + 3} fontSize="9" textAnchor="end" fill={BLUE}>batas pelarut</text>
          {s.zat.map((z, i) => {
            const x = 125 + (i * 70) / (s.zat.length - 1);
            const jz = jarakZat(z.rf, d);
            return (
              <g key={z.nama}>
                {d > 0 && <ellipse cx={x} cy={Y0 - jz * K} rx="9" ry="6" fill={z.warna} opacity="0.95" />}
                {d > 0 && <text x={x + 13} y={Y0 - jz * K + 3} fontSize="9" fontWeight="700" fill={INK}>{num(rf(jz, d), 2)}</text>}
              </g>
            );
          })}
          <rect x="100" y="156" width="120" height="6" fill={BLUE} opacity="0.5" />
        </svg>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Pelarut naik" value={`${num(d, 1)} cm`} />
          <Readout label="Zat terpisah" value={String(s.zat.length)} />
          <Readout label="Rf tertinggi" value={num(Math.max(...s.zat.map((z) => z.rf)), 2)} />
        </div>
        <Status>{d === 0 ? "Pelarut belum naik; geser batas pelarut." : `Setiap zat naik dengan Rf tetap: zat ${s.zat[0].nama} (Rf ${num(s.zat[0].rf, 2)}) paling jauh terbawa, sedangkan zat yang lebih terikat kertas tertinggal di bawah.`}</Status>
      </div>
      <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="Sampel">{SAMPEL.map((x, i) => <button key={x.id} type="button" aria-pressed={si === i} onClick={() => setSi(i)} className={`${simChip} !px-3 bg-zinc-800`}>{x.nama}</button>)}</div>
      <label className="mt-3 grid gap-1 text-sm font-bold">Jarak pelarut naik: {num(d, 1)} cm
        <input type="range" min={0} max={8} step={0.1} value={d} onChange={(e) => setD(+e.target.value)} className={range} />
      </label>
      <ul className="mt-2 space-y-1 text-sm text-zinc-400">
        {d > 0 && s.zat.map((z) => <li key={z.nama}>{z.nama}: Rf = jarak zat / jarak pelarut = {num(jarakZat(z.rf, d), 1)} / {num(d, 1)} = <strong className="text-current">{num(rf(jarakZat(z.rf, d), d), 2)}</strong></li>)}
      </ul>
    </>
  );
}
