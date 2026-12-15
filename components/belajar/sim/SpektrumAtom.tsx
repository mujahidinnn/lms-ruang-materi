/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useRef, useState } from "react";
import Frame, { G, reducedMotion, simChip } from "./Frame";
import { Readout, Status } from "./FisikaKit";
import { useFixedStep } from "./useFixedStep";
import { num } from "../../../lib/sim/angka";
import { MAX_N, SERIES, colorOf, kind, photonEnergy, region, seriesLines, wavelength } from "../../../lib/sim/spektrum";

const CX = 160, CY = 150, RMAX = 146;
const rOf = (n: number) => 8 + 132 * ((n * n - 1) / 48) ** 0.7;
const ANG = (-50 * Math.PI) / 180;
const warna = (nm: number) => (nm < 425 ? "ungu" : nm < 490 ? "biru" : nm < 560 ? "hijau" : nm < 585 ? "kuning" : nm < 625 ? "jingga" : "merah");
const ease = (p: number) => p * p * (3 - 2 * p);
const nm1 = (x: number) => num(x, 1);

export default function SpektrumAtom({ title }: { title: string }) {
  const still = reducedMotion();
  const [ev, setEv] = useState({ from: 3, to: 2 });
  const p = useRef(1);
  const redraw = useFixedStep(!still && p.current < 1, 1 / 60, (dt) => { p.current = Math.min(1, p.current + dt / 1.1); return p.current < 1; });
  void redraw;

  const jump = (to: number) => {
    if (to === ev.to) return;
    setEv({ from: ev.to, to });
    p.current = still ? 1 : 0;
  };
  const { from, to } = ev;
  const k = kind(from, to);
  const hi = Math.max(from, to), lo = Math.min(from, to);
  const nm = wavelength(hi, lo), e = photonEnergy(hi, lo), col = colorOf(nm);
  const emit = k === "emisi";

  const re = rOf(from) + (rOf(to) - rOf(from)) * ease(p.current);
  const pr = emit ? rOf(to) + (RMAX - rOf(to)) * p.current : RMAX - (RMAX - rOf(to)) * p.current;
  const pos = (r: number) => ({ x: CX + r * Math.cos(ANG), y: CY + r * Math.sin(ANG) });
  const el = pos(re), ph = pos(pr);

  // Garis spektrum deret (lo = kulit akhir deret).
  const ser = SERIES.find((s) => s.nf === lo) ?? SERIES[SERIES.length - 1];
  const lines = seriesLines(ser.nf, 6);
  const nms = lines.map((l) => l.nm);
  const vis = ser.region === "tampak";
  const a = vis ? 380 : wavelength(1e9, ser.nf) * 0.97, b = vis ? 700 : Math.max(...nms) * 1.04;
  const sx = (w: number) => 14 + ((w - a) / (b - a)) * 332;

  const msg = `${emit ? "Emisi" : "Absorpsi"}: elektron ${emit ? "turun" : "naik"} dari n = ${from} ke n = ${to}, ${emit ? "melepas" : "menyerap"} foton ${num(e)} eV, λ = ${nm1(nm)} nm (${region(nm) === "tampak" ? warna(nm) + ", tampak" : region(nm) === "UV" ? "ultraungu, tak terlihat" : "inframerah, tak terlihat"}).`;

  return (
    <Frame title={title} hint="Ketuk kulit atom atau tombol n untuk melompatkan elektron: selisih energinya menjadi foton dengan panjang gelombang tertentu.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 320 300" role="img" aria-label={`Model Bohr hidrogen: elektron ${emit ? "turun" : "naik"} dari kulit ${from} ke kulit ${to}, foton ${nm1(nm)} nanometer`} className="mx-auto h-auto w-full max-w-sm">
          {Array.from({ length: MAX_N }, (_, i) => i + 1).map((n) => (
            <g key={n}>
              <circle cx={CX} cy={CY} r={rOf(n)} fill="none" stroke={n === to ? G : "#3b4326"} strokeWidth="1.5" strokeDasharray={n === to ? undefined : "3 4"} />
              <circle cx={CX} cy={CY} r={rOf(n)} fill="none" stroke="transparent" strokeWidth="22" style={{ cursor: "pointer" }} onClick={() => jump(n)} />
              <text x={CX + rOf(n) * Math.cos(Math.PI / 4) + 3} y={CY + rOf(n) * Math.sin(Math.PI / 4) + 11} fontSize="10" fill="#8a9171" pointerEvents="none">n={n}</text>
            </g>
          ))}
          <circle cx={CX} cy={CY} r="6" fill="#ff6b4a" /><text x={CX} y={CY + 3} fontSize="8" textAnchor="middle" fill="#12140d" fontWeight="800">+</text>
          {p.current < 1 || still ? (
            <g>
              <circle cx={ph.x} cy={ph.y} r="9" fill={col} opacity="0.25" />
              <circle cx={ph.x} cy={ph.y} r="4.5" fill={col} stroke="#fff" strokeWidth="1" />
            </g>
          ) : null}
          <circle cx={el.x} cy={el.y} r="6" fill="#7dd3fc" stroke="#12140d" strokeWidth="2" />
          <text x={el.x} y={el.y + 3} fontSize="9" textAnchor="middle" fill="#12140d" fontWeight="800" pointerEvents="none">−</text>
        </svg>

        <svg viewBox="0 0 360 96" role="img" aria-label={`Garis spektrum deret ${ser.name}`} className="mt-1 h-auto w-full">
          <defs>
            <linearGradient id="bohrbar" x1="0" x2="1" y1="0" y2="0">
              {Array.from({ length: 12 }, (_, i) => <stop key={i} offset={i / 11} stopColor={colorOf(380 + (i / 11) * 320)} stopOpacity="0.35" />)}
            </linearGradient>
          </defs>
          <rect x="14" y="14" width="332" height="40" fill={vis ? "url(#bohrbar)" : "#191a16"} stroke="#3b4326" />
          {lines.map((l) => {
            const on = l.ni === hi && ser.nf === lo;
            return <path key={l.ni} d={`M${sx(l.nm)} 14V54`} stroke={colorOf(l.nm)} strokeWidth={on ? 4 : 2.2} />;
          })}
          {ser.nf === lo && <text x={Math.min(300, Math.max(30, sx(nm)))} y="70" fontSize="11" textAnchor="middle" fill={col} fontWeight="700">{nm1(nm)} nm</text>}
          <text x="14" y="88" fontSize="10" fill="#8a9171">{num(a, 0)} nm</text>
          <text x="346" y="88" fontSize="10" textAnchor="end" fill="#8a9171">{num(b, 0)} nm</text>
          <text x="180" y="88" fontSize="10" textAnchor="middle" fill="#8a9171">deret {ser.name} ({ser.region})</text>
        </svg>

        <div className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <Readout label="Lompatan" value={`n ${from} → ${to}`} />
          <Readout label="Energi foton" value={`${num(e)} eV`} />
          <Readout label="Panjang gelombang" value={`${nm1(nm)} nm`} />
          <Readout label={emit ? "Emisi" : "Absorpsi"} value={region(nm)} />
        </div>
        <Status>{msg}</Status>
      </div>

      <p className="mb-1 mt-4 text-sm font-bold">Elektron pindah ke kulit n =</p>
      <div className="grid grid-cols-7 gap-1" role="group" aria-label="Kulit tujuan">
        {Array.from({ length: MAX_N }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" className={`${simChip} !px-0`} aria-pressed={n === to} onClick={() => jump(n)}>{n}</button>
        ))}
      </div>
      <p className="mt-2 text-sm text-zinc-400">
        E = 13,6 (1/{lo}² − 1/{hi}²) = <strong className="text-current">{num(e)} eV</strong>; 1/λ = R<sub>H</sub>(1/{lo}² − 1/{hi}²) → λ = <strong className="text-current">{nm1(nm)} nm</strong> (di udara). Energi ionisasi: dari n = 1 ke ∞ = 13,6 eV.
      </p>

      <div className="mt-3 overflow-hidden rounded-xl border-2 border-noir text-xs sm:text-sm" role="table" aria-label="Deret spektrum hidrogen">
        <div role="row" className="grid grid-cols-[5.5rem_3rem_1fr] gap-x-2 bg-zinc-800 px-2 py-1 font-bold">
          <span role="columnheader">Deret</span><span role="columnheader">Daerah</span><span role="columnheader">λ garis pertama (nm)</span>
        </div>
        {SERIES.map((s) => (
          <div key={s.nf} role="row" className={`grid grid-cols-[5.5rem_3rem_1fr] gap-x-2 px-2 py-1 ${s.nf === lo ? "bg-[#1d2213] text-[#e8efd6]" : ""}`}>
            <span role="cell" className="font-bold">{s.name} (n→{s.nf})</span>
            <span role="cell">{s.region}</span>
            <span role="cell" className="flex flex-wrap gap-x-2">
              {seriesLines(s.nf, 4).map((l) => <span key={l.ni} style={{ color: colorOf(l.nm) }} className="font-bold">{nm1(l.nm)}</span>)}
            </span>
          </div>
        ))}
      </div>
    </Frame>
  );
}
