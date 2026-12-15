/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useRef, useState } from "react";
import Frame, { G, Glow, reducedMotion, simChip } from "./Frame";
import { Feedback, HOT, INKTEXT, MUTED, Readout, range } from "./Parts";
import { useFixedStep } from "./useFixedStep";
import { num } from "../../../lib/sim/angka";
import { C_LIGHT, LOGAM, arusFoto, ekMaks, fotonEv, freqAmbang, hzKeNm, kelajuan, lepas, nmAmbang } from "../../../lib/sim/fotolistrik";

type P = { x: number; y: number };
type E = { x: number; y: number; vx: number; vy: number; life: number };
const PX = 250; // posisi pelat
const warna = (nm: number) => (nm < 380 ? "#c4a3ff" : nm > 700 ? "#ff6b4a" : `hsl(${Math.round(270 - ((nm - 380) / 320) * 270)} 90% 62%)`);

export default function EfekFotolistrik({ title }: { title: string }) {
  const [nm, setNm] = useState(400);
  const [inten, setInten] = useState(60);
  const [logam, setLogam] = useState(2);
  const [modeF, setModeF] = useState(false);
  const [jalan, setJalan] = useState(true);
  const still = reducedMotion();
  const w = LOGAM[logam].w;
  const e = fotonEv(nm), ek = ekMaks(nm, w), ok = lepas(nm, w);
  const ambang = nmAmbang(w);
  const st = useRef({ ph: [] as P[], el: [] as E[], acc: 0, rnd: 1 });
  const cfg = useRef({ nm, inten, w });
  cfg.current = { nm, inten, w };

  useFixedStep(jalan && !still, 1 / 60, (dt) => {
    const s = st.current, c = cfg.current;
    const rnd = () => ((s.rnd = (s.rnd * 16807) % 2147483647) / 2147483647);
    s.acc += dt * (1 + (c.inten / 100) * 9);
    while (s.acc >= 1) { s.acc -= 1; s.ph.push({ x: 40, y: 40 + rnd() * 100 }); }
    const emit = fotonEv(c.nm) > c.w, v = Math.min(130, 25 + 60 * Math.sqrt(ekMaks(c.nm, c.w)));
    for (const p of s.ph) {
      p.x += 140 * dt;
      if (p.x >= PX) {
        p.x = -1;
        if (emit) { const a = 2.6 + rnd() * 0.8; s.el.push({ x: PX - 4, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * (rnd() < 0.5 ? 1 : -1), life: 1 }); }
      }
    }
    s.ph = s.ph.filter((p) => p.x >= 0);
    for (const q of s.el) { q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt * 0.6; }
    s.el = s.el.filter((q) => q.life > 0 && q.y > 5 && q.y < 195);
  });

  const phs = still ? [{ x: 80, y: 70 }, { x: 140, y: 110 }, { x: 200, y: 80 }] : st.current.ph;
  const els = still && ok ? [{ x: 215, y: 60, vx: 0, vy: 0, life: 1 }, { x: 200, y: 130, vx: 0, vy: 0, life: 1 }] : st.current.el;
  const f14 = C_LIGHT / (nm * 1e-9) / 1e14;
  const scale = 48; // eV -> px
  const ekStr = num(ek);

  return (
    <Frame title={title} hint="Atur warna cahaya, intensitas, dan logam: elektron baru lepas bila energi satu foton melampaui fungsi kerja logam.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 200" role="img" aria-label={`Cahaya ${num(nm, 0)} nm mengenai pelat ${LOGAM[logam].nama}; ${ok ? "elektron terlepas" : "tidak ada elektron terlepas"}`} className="h-auto w-full">
          <Glow id="fotoglow" />
          <rect x="6" y="70" width="30" height="60" rx="6" fill="#1d2213" stroke="#3b4326" strokeWidth="2" />
          <text x="21" y="104" fontSize="10" textAnchor="middle" fill={MUTED}>sumber</text>
          <rect x={PX} y="20" width="14" height="160" rx="3" fill="#8b8d81" stroke={INKTEXT} strokeWidth="1.5" />
          <text x={PX + 28} y="104" fontSize="10" fill={MUTED}>{LOGAM[logam].nama}</text>
          {phs.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={3 + inten / 40} fill={warna(nm)} filter="url(#fotoglow)" opacity={0.95} />)}
          {els.map((q, i) => <circle key={`e${i}`} cx={q.x} cy={q.y} r="3" fill={G} opacity={q.life} />)}
          {/* bar energi */}
          <text x="10" y="168" fontSize="10" fill={MUTED}>energi foton hf</text>
          <rect x="10" y="172" width={e * scale} height="10" rx="3" fill={warna(nm)} opacity="0.9" />
          <path d={`M${10 + w * scale} 168V188`} stroke={HOT} strokeWidth="2.5" />
          <text x={Math.min(10 + w * scale + 4, 250)} y="196" fontSize="10" fill={HOT} fontWeight="700">W = {num(w)} eV</text>
        </svg>
        <div className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <Readout label="Energi foton" value={`${num(e)} eV`} />
          <Readout label="Ek maks" value={`${ekStr} eV`} hot={!ok} />
          <Readout label="Potensial henti" value={`${ekStr} V`} hot={!ok} />
          <Readout label="Arus foto (skala model)" value={`${num(arusFoto(nm, w, inten / 100), 0)} µA`} hot={!ok} />
        </div>
        <Feedback tone={ok ? "good" : "hot"}>
          {ok
            ? `Elektron lepas: foton ${num(e)} eV > W ${num(w)} eV, sisanya ${ekStr} eV jadi energi kinetik; intensitas ${num(inten, 0)}% hanya menentukan jumlah elektron.`
            : `Tidak ada elektron: foton hanya ${num(e)} eV < W ${num(w)} eV (ambang ${num(ambang, 0)} nm). Intensitas ${num(inten, 0)}% pun tak membantu; pakai λ lebih pendek.`}
        </Feedback>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1 text-sm font-bold">
          <div className="flex flex-wrap items-center gap-2">
            <span>{modeF ? `Frekuensi: ${num(f14, 2)}×10¹⁴ Hz` : `Panjang gelombang: ${num(nm, 0)} nm`}</span>
            <button type="button" aria-pressed={modeF} onClick={() => setModeF(!modeF)} className={`${simChip} bg-zinc-800`}>{modeF ? "ganti ke λ" : "ganti ke f"}</button>
          </div>
          {modeF
            ? <input aria-label="Frekuensi" type="range" min={4.3} max={15} step={0.1} value={Math.min(15, Math.max(4.3, Math.round(f14 * 10) / 10))} onChange={(ev) => setNm(Math.round(hzKeNm(+ev.target.value * 1e14)))} className={range} />
            : <input aria-label="Panjang gelombang" type="range" min={200} max={700} step={1} value={nm} onChange={(ev) => setNm(+ev.target.value)} className={range} />}
        </div>
        <label className="grid gap-1 text-sm font-bold">Intensitas: {num(inten, 0)}%
          <input type="range" min={10} max={100} step={5} value={inten} onChange={(ev) => setInten(+ev.target.value)} className={range} />
        </label>
      </div>
      <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Pilih logam">
        {LOGAM.map((l, i) => <button key={l.id} type="button" aria-pressed={i === logam} onClick={() => setLogam(i)} className={`${simChip} bg-zinc-800`}>{l.nama} {num(l.w)} eV</button>)}
        {!still && <button type="button" onClick={() => setJalan(!jalan)} className={`${simChip} bg-zinc-800`}>{jalan ? "Jeda" : "Lanjut"}</button>}
      </div>
      <p className="mt-1 text-sm text-zinc-400">Ek maks = hf − W = {num(e)} − {num(w)} = <strong className="text-current">{ekStr} eV</strong>; f ambang = W/h = {num(freqAmbang(w) / 1e14)}×10¹⁴ Hz{ok ? `; v maks ≈ ${num(kelajuan(ek) / 1e5)}×10⁵ m/s` : ""}</p>
    </Frame>
  );
}
