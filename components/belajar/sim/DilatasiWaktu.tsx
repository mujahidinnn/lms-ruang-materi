/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useRef, useState } from "react";
import Frame, { G, reducedMotion, simButton, simChip, simGhost } from "./Frame";
import { Feedback, HOT, INKTEXT, MUTED, Readout, range } from "./Parts";
import { useFixedStep } from "./useFixedStep";
import { num } from "../../../lib/sim/angka";
import { PRESET, fmtDurasi, gamma, kontraksi, tertinggal, waktuBergerak } from "../../../lib/sim/relativitas";

const STEP = 1 / 30;
const LAJU = 600; // detik bumi per detik layar

function Jam({ cx, t, color, label }: { cx: number; t: number; color: string; label: string }) {
  const a = ((t / 3600) % 1) * 2 * Math.PI, m = Math.floor(t / 60) % 60, s = Math.floor(t) % 60;
  return (
    <g>
      <circle cx={cx} cy="52" r="38" fill="#12140d" stroke={color} strokeWidth="3" />
      {Array.from({ length: 12 }, (_, k) => <path key={k} d={`M${cx + Math.sin((k * Math.PI) / 6) * 32} ${52 - Math.cos((k * Math.PI) / 6) * 32}L${cx + Math.sin((k * Math.PI) / 6) * 36} ${52 - Math.cos((k * Math.PI) / 6) * 36}`} stroke={MUTED} strokeWidth="2" />)}
      <path d={`M${cx} 52L${cx + Math.sin(a) * 28} ${52 - Math.cos(a) * 28}`} stroke={color} strokeWidth="3" strokeLinecap="round" />
      <circle cx={cx} cy="52" r="3" fill={color} />
      <text x={cx} y="106" fontSize="11" textAnchor="middle" fill={INKTEXT} fontWeight="700">{label}</text>
      <text x={cx} y="120" fontSize="11" textAnchor="middle" fill={color} fontWeight="700">{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}</text>
    </g>
  );
}

export default function DilatasiWaktu({ title }: { title: string }) {
  const [b, setB] = useState(0.8);
  const [jalan, setJalan] = useState(true);
  const t = useRef(0);
  const still = reducedMotion();
  useFixedStep(jalan && !still, STEP, () => { t.current += STEP * LAJU; });
  const te = still ? 1800 : t.current, tm = waktuBergerak(te, b), g = gamma(b);
  const lag = te - tm, perHari = tertinggal(b) * 86400;
  const preset = PRESET.find((p) => Math.abs(p.beta - b) < 1e-12);
  // grafik gamma vs beta
  const GM = 24, X = (v: number) => 30 + v * 320, Y = (v: number) => 142 - (Math.min(v, GM) / GM) * 128;
  const kurva = Array.from({ length: 100 }, (_, i) => { const v = (i / 99) * 0.999; return `${i ? "L" : "M"}${X(v).toFixed(1)} ${Y(gamma(v)).toFixed(1)}`; }).join("");
  const cepat = b >= 0.5;

  return (
    <Frame title={title} hint="Dua jam berjalan bersama; makin dekat kecepatan cahaya, jam pesawat makin tertinggal dari jam di bumi.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 128" role="img" aria-label={`Jam bumi ${Math.floor(te / 60)} menit, jam pesawat ${Math.floor(tm / 60)} menit pada ${num(b, 3)} c`} className="h-auto w-full">
          <Jam cx={80} t={te} color={G} label="Jam di bumi" />
          <Jam cx={280} t={tm} color={cepat ? HOT : "#7dd3fc"} label="Jam pesawat" />
          <path d="M140 52h80" stroke={MUTED} strokeDasharray="4 4" />
          <text x="180" y="46" fontSize="11" textAnchor="middle" fill={INKTEXT} fontWeight="700">γ = {num(g, g < 1.001 ? 6 : 3)}</text>
        </svg>
        <svg viewBox="0 0 360 170" role="img" aria-label="Grafik faktor Lorentz terhadap v/c" className="mt-2 h-auto w-full">
          <path d={`M30 14V142H350`} fill="none" stroke="#3b4326" strokeWidth="2" />
          {[0, 0.5, 1].map((v) => <text key={v} x={X(v)} y="158" fontSize="10" textAnchor="middle" fill={MUTED}>{num(v, 1)}</text>)}
          {[1, 10, 20].map((v) => <text key={v} x="26" y={Y(v) + 4} fontSize="10" textAnchor="end" fill={MUTED}>{v}</text>)}
          <text x="350" y="168" fontSize="9" textAnchor="end" fill={MUTED}>v/c</text>
          <path d={kurva} fill="none" stroke={G} strokeWidth="2.5" />
          <circle cx={X(b)} cy={Y(g)} r="6" fill={cepat ? HOT : "#7dd3fc"} stroke={INKTEXT} strokeWidth="2" />
          <text x={Math.min(X(b), 300)} y={Math.max(Y(g) - 10, 12)} fontSize="10" textAnchor={X(b) > 300 ? "start" : "middle"} fill={INKTEXT}>γ = {num(g, 2)}</text>
        </svg>
        <div className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <Readout label="Kecepatan" value={`${num(b, b < 0.01 ? 7 : 3)} c`} />
          <Readout label="Faktor γ" value={num(g, g < 1.001 ? 9 : 4)} />
          <Readout label="Jam pesawat tertinggal" value={fmtDurasi(lag)} hot={cepat} />
          <Readout label="Tongkat 1 m tampak" value={`${num(kontraksi(1, b), 3)} m`} />
        </div>
        <Feedback tone={cepat ? "hot" : "info"}>
          {cepat
            ? `Pada ${num(b, 3)} c, tiap 1 jam di bumi jam pesawat hanya maju ${fmtDurasi(3600 / g)}, dan panjang searah gerak menyusut jadi ${num(100 / g, 1)}%.`
            : `Efeknya sangat kecil: per hari bumi jam pesawat tertinggal hanya ${fmtDurasi(perHari)}.`}
        </Feedback>
      </div>

      <label className="mt-4 grid gap-1 text-sm font-bold">Kecepatan v/c: {num(b, b < 0.01 ? 7 : 3)}
        <input type="range" min={0} max={0.999} step={0.001} value={Math.round(b * 1000) / 1000} onChange={(e) => setB(+e.target.value)} className={range} />
      </label>
      <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Preset kecepatan">
        {PRESET.map((p) => <button key={p.id} type="button" aria-pressed={preset?.id === p.id} onClick={() => setB(p.beta)} className={`${simChip} bg-zinc-800`}>{p.nama}</button>)}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {!still && <button type="button" className={simButton} onClick={() => setJalan(!jalan)}>{jalan ? "Jeda" : "Lanjut"}</button>}
        <button type="button" className={simGhost} onClick={() => { t.current = 0; setB(b); }}>Ulang jam</button>
      </div>
      <p className="mt-2 text-sm text-zinc-400">γ = 1/√(1 − v²/c²) = 1/√(1 − {num(b, 3)}²) = <strong className="text-current">{num(g, 4)}</strong>; Δt = γ·Δt₀; L = L₀/γ = 1 / {num(g, 4)} = {num(kontraksi(1, b), 4)} m. Jam dijalankan {LAJU} kali lebih cepat dari waktu layar.</p>
    </Frame>
  );
}
