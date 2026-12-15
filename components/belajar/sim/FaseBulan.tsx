import { useState } from "react";
import Frame, { G, reducedMotion, simGhost } from "./Frame";
import { Readout, Slider, Status } from "./FisikaKit";
import { useFixedStep } from "./useFixedStep";
import { num } from "../../../lib/sim/angka";
import { JARAK_KM, SINODIK, TILT_DEG, elongasi, iluminasi, namaFase, sejajar, simpanganMaks, waxing } from "../../../lib/sim/bulan";

const EX = 190, EY = 100, OR = 70; // Bumi dan jari-jari orbit (tidak berskala)
const SUN = "#ffd166", MOONC = "#e8e6d8";

// Piringan Bulan seperti dilihat dari Bumi (belahan utara): terang di kanan saat menuju purnama.
function Disk({ cx, cy, r, hari }: { cx: number; cy: number; r: number; hari: number }) {
  const th = elongasi(hari), c = Math.cos(th), rx = Math.abs(c) * r;
  const lit = `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx} ${r} 0 0 ${c > 0 ? 0 : 1} 0 ${-r}Z`;
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <circle r={r} fill="#23251d" stroke="#3b4326" strokeWidth="1.5" />
      <path d={lit} fill={MOONC} transform={waxing(hari) ? undefined : "scale(-1 1)"} />
    </g>
  );
}

export default function FaseBulan({ title }: { title: string }) {
  const [hari, setHari] = useState(7.4);
  const [play, setPlay] = useState(false);
  const still = reducedMotion();
  useFixedStep(play && !still, 1 / 60, (dt) => { setHari((h) => (h + dt * 2) % SINODIK); });

  const th = elongasi(hari);
  const mx = EX - OR * Math.cos(th), my = EY + OR * Math.sin(th);
  const ilu = iluminasi(hari), nama = namaFase(hari), gerhana = sejajar(hari);
  const pct = num(ilu * 100, 0);
  const msg = gerhana === "matahari"
    ? `Bulan tepat di antara Matahari dan Bumi, sisi terangnya membelakangi kita. Gerhana matahari hanya terjadi bila bidang orbit bertemu: orbit miring ${num(TILT_DEG, 1)}°.`
    : gerhana === "bulan"
      ? `Bumi di antara Matahari dan Bulan, piringan terang penuh. Gerhana bulan hanya terjadi bila Bulan juga melewati bidang orbit Bumi; biasanya ia lewat di atas atau di bawah bayangan.`
      : `${nama}: Bulan di hari ke-${num(hari, 1)}, ${pct}% piringannya terang; separuh Bulan selalu disinari, tetapi dari Bumi kita hanya melihat sebagian.`;

  return (
    <Frame title={title} hint="Geser hari dalam satu bulan sinodik: lihat posisi Bulan dari atas dan bentuknya di langit dari Bumi.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 200" role="img" aria-label={`Bulan di hari ke-${num(hari, 1)}: ${nama}, ${pct} persen terang`} className="h-auto w-full">
          <circle cx="40" cy={EY} r="22" fill={SUN} />
          <text x="40" y={EY + 4} fontSize="10" textAnchor="middle" fill="#12140d" fontWeight="800">Matahari</text>
          {[-40, -20, 0, 20, 40].map((y) => <path key={y} d={`M72 ${EY + y}H${EX - OR - 14}`} stroke={SUN} strokeWidth="1" opacity="0.35" />)}
          <circle cx={EX} cy={EY} r={OR} fill="none" stroke="#3b4326" strokeWidth="1.5" strokeDasharray="3 4" />
          <circle cx={EX} cy={EY} r="12" fill="#3b82c4" /><text x={EX} y={EY + 26} fontSize="10" textAnchor="middle" fill="#e8efd6">Bumi</text>
          <g fontSize="9" fill="#ff6b4a" fontWeight="700">
            <circle cx={EX - OR} cy={EY} r="3" fill="#ff6b4a" /><text x={EX - OR} y={EY - 9} textAnchor="middle">gerhana matahari?</text>
            <circle cx={EX + OR} cy={EY} r="3" fill="#ff6b4a" /><text x={EX + OR} y={EY - 9} textAnchor="middle">gerhana bulan?</text>
          </g>
          <circle cx={mx} cy={my} r="9" fill="#23251d" stroke={MOONC} strokeWidth="1" />
          <path d={`M${mx} ${my - 9}A9 9 0 0 0 ${mx} ${my + 9}Z`} fill={MOONC} />
          <text x="352" y="194" fontSize="9" textAnchor="end" fill="#8a9171">tampak dari atas kutub utara, tidak berskala</text>
        </svg>

        <div className="mt-2 flex items-center gap-4">
          <svg viewBox="0 0 96 96" className="h-24 w-24 shrink-0" role="img" aria-label={`Tampilan dari Bumi: ${nama}`}>
            <Disk cx={48} cy={48} r={42} hari={hari} />
          </svg>
          <div className="min-w-0">
            <p className="text-lg font-extrabold" style={{ color: G }}>{nama}</p>
            <p className="text-sm text-zinc-300">Terang {pct}% · umur {num(hari, 1)} hari</p>
          </div>
        </div>

        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Hari ke-" value={num(hari, 1)} />
          <Readout label="Terang" value={`${pct}%`} />
          <Readout label="Sudut θ" value={`${num((th * 180) / Math.PI, 0)}°`} />
        </div>
        <Status hot={gerhana !== null}>{msg}</Status>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <Slider label="Hari dalam bulan sinodik" text={`${num(hari, 1)} hari`} value={hari} min={0} max={29.5} step={0.1} onChange={(v) => { setPlay(false); setHari(v); }} />
        <button type="button" className={simGhost} disabled={still} onClick={() => setPlay((p) => !p)}>{play ? "Jeda" : "Putar"}</button>
      </div>
      <p className="mt-2 text-sm text-zinc-400">
        Terang = (1 − cos θ)/2 = (1 − cos {num((th * 180) / Math.PI, 0)}°)/2 = <strong className="text-current">{pct}%</strong>, dengan θ = 360° × {num(hari, 1)}/{num(SINODIK, 2)}. Orbit Bulan miring {num(TILT_DEG, 1)}° terhadap orbit Bumi: simpangannya sampai ±{num(simpanganMaks() / 1000, 1)} ribu km ({num(JARAK_KM / 1000, 1)} ribu km × sin {num(TILT_DEG, 1)}°), jauh melebihi lebar bayangan Bumi di jarak Bulan (sekitar 9 ribu km), jadi gerhana tidak terjadi tiap bulan.
      </p>
    </Frame>
  );
}
