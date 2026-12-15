/* eslint-disable react-hooks/set-state-in-effect -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useEffect, useState } from "react";
import Frame, { G, reducedMotion, simGhost } from "./Frame";
import { Readout, Slider, Status, useLoop } from "./FisikaKit";
import { PRESETS, beatHz, kondisi, speed, total, y, type Gel } from "../../../lib/sim/gelombang";
import { num } from "../../../lib/sim/angka";

const X = 12, PX = 30, K = 38, N = 144, MID = 80;
const poly = (fn: (x: number) => number) =>
  Array.from({ length: N + 1 }, (_, i) => { const x = (i / N) * X; return `${(x * PX).toFixed(1)},${(MID - fn(x) * K).toFixed(1)}`; }).join(" ");
const BLUE = "#7ad3ff", PINK = "#ff9ec4";

const TEKS = {
  konstruktif: "Konstruktif: kedua gelombang sefase, puncak bertemu puncak, amplitudo hasil menjadi jumlahnya.",
  destruktif: "Destruktif: beda fase 180°, puncak bertemu lembah, gelombang saling meniadakan.",
  sebagian: "Interferensi sebagian: beda fase di antara sefase dan berlawanan fase, amplitudo hasil di antara selisih dan jumlahnya.",
  layangan: "Layangan: dua frekuensi berdekatan membuat amplitudo hasil naik-turun berkala.",
  campuran: "Frekuensi atau panjang gelombang berbeda jauh: hasil jumlah tidak beraturan, tidak ada pola tunggal.",
} as const;

export default function GelombangSuperposisi({ title }: { title: string }) {
  const [[a, b], setW] = useState<[Gel, Gel]>(PRESETS.konstruktif);
  const [t, setT] = useState(0);
  const [play, setPlay] = useState(false);
  useEffect(() => setPlay(!reducedMotion()), []);
  useLoop(play, (dt) => setT((v) => v + dt));
  const k = kondisi(a, b);
  const set = (i: 0 | 1, p: Partial<Gel>) => setW(([p0, p1]) => (i ? [p0, { ...p1, ...p }] : [{ ...p0, ...p }, p1]));
  const preset = (n: keyof typeof PRESETS) => { setW(PRESETS[n]); setT(0); };
  const bt = beatHz(a, b);

  return (
    <Frame title={title} hint="Atur dua gelombang atau pilih preset: garis tipis adalah gelombang tunggal, garis tebal adalah hasil penjumlahannya.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 160" role="img" aria-label={`Dua gelombang sinus dan hasil penjumlahannya; amplitudo hasil ${k.amp === null ? "berubah-ubah" : num(k.amp, 2) + " m"}`} className="h-auto w-full">
          <path d={`M0 ${MID}H360`} stroke="#3b4326" strokeWidth="1" />
          <polyline points={poly((x) => y(a, x, t))} fill="none" stroke={BLUE} strokeWidth="1.5" opacity="0.8" />
          <polyline points={poly((x) => y(b, x, t))} fill="none" stroke={PINK} strokeWidth="1.5" opacity="0.8" />
          <polyline points={poly((x) => total(a, b, x, t))} fill="none" stroke={G} strokeWidth="3.5" strokeLinejoin="round" />
          <text x="6" y="154" fontSize="10" fill={BLUE}>gelombang 1</text>
          <text x="80" y="154" fontSize="10" fill={PINK}>gelombang 2</text>
          <text x="160" y="154" fontSize="10" fill={G} fontWeight="700">jumlah</text>
        </svg>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="v₁ = f₁·λ₁" value={`${num(speed(a), 2)} m/s`} />
          <Readout label="v₂ = f₂·λ₂" value={`${num(speed(b), 2)} m/s`} />
          <Readout label={k.jenis === "layangan" || bt > 0 ? "f layangan" : "Amp. hasil"} value={bt > 0 ? `${num(bt, 2)} Hz` : `${num(k.amp ?? 0, 2)} m`} />
        </div>
        <Status hot={k.jenis === "destruktif"}>{TEKS[k.jenis]}</Status>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={simGhost} onClick={() => preset("konstruktif")}>Konstruktif</button>
        <button type="button" className={simGhost} onClick={() => preset("destruktif")}>Destruktif</button>
        <button type="button" className={simGhost} onClick={() => preset("layangan")}>Layangan</button>
        <button type="button" className={simGhost} aria-pressed={play} onClick={() => setPlay((p) => !p)}>{play ? "Jeda" : "Jalankan"}</button>
      </div>
      <div className="mt-3 grid gap-x-4 gap-y-3 sm:grid-cols-2">
        {([a, b] as const).map((w, i) => (
          <fieldset key={i} className="grid gap-2 border-0 p-0">
            <legend className="mb-1 text-sm font-extrabold" style={{ color: i ? PINK : BLUE }}>Gelombang {i + 1}</legend>
            <Slider label="Amplitudo" text={`${num(w.a, 1)} m`} value={w.a} min={0.1} max={1} step={0.1} onChange={(v) => set(i as 0 | 1, { a: v })} />
            <Slider label="Frekuensi" text={`${num(w.f, 2)} Hz`} value={w.f} min={0.5} max={2} step={0.05} onChange={(v) => set(i as 0 | 1, { f: v })} />
            <Slider label="Panjang gelombang" text={`${num(w.lam, 2)} m`} value={w.lam} min={2} max={6} step={0.05} onChange={(v) => set(i as 0 | 1, { lam: v })} />
            <Slider label="Fase" text={`${w.phi}°`} value={w.phi} min={0} max={360} step={5} onChange={(v) => set(i as 0 | 1, { phi: v })} />
          </fieldset>
        ))}
      </div>
      <p className="mt-2 text-sm text-zinc-400">v = f × λ: <strong className="text-current">{num(a.f, 2)} × {num(a.lam, 2)} = {num(speed(a), 2)} m/s</strong> dan <strong className="text-current">{num(b.f, 2)} × {num(b.lam, 2)} = {num(speed(b), 2)} m/s</strong>; f layangan = |f₁ − f₂| = |{num(a.f, 2)} − {num(b.f, 2)}| = <strong className="text-current">{num(bt, 2)} Hz</strong></p>
    </Frame>
  );
}
