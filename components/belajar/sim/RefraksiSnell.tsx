import { useState } from "react";
import Frame, { G, simChip } from "./Frame";
import { Readout, Slider, Status } from "./FisikaKit";
import { MEDIA, critical, reflectance, refract } from "../../../lib/sim/refraksi";
import { num, rad } from "../../../lib/sim/angka";

const CX = 180, CY = 105, L = 95, RAY = "#ffe28a";

export default function RefraksiSnell({ title }: { title: string }) {
  const [i1, setI1] = useState(0);
  const [i2, setI2] = useState(2);
  const [t1, setT1] = useState(30);
  const n1 = MEDIA[i1].n, n2 = MEDIA[i2].n;
  const { sin2, theta2 } = refract(n1, n2, t1);
  const tc = critical(n1, n2);
  const R = reflectance(n1, n2, t1);
  const sx = Math.sin(rad(t1)), cx = Math.cos(rad(t1));
  const tir = theta2 === null;
  const s2 = theta2 === null ? 0 : Math.sin(rad(theta2)), c2 = theta2 === null ? 0 : Math.cos(rad(theta2));
  const shade = (n: number) => 0.04 + 0.22 * Math.min(1, (n - 1) / 1.42);

  const teks = tir ? `Pemantulan sempurna: θ₁ = ${t1}° melewati sudut kritis ${num(tc!, 2)}°, tidak ada sinar yang masuk ke ${MEDIA[i2].nama.toLowerCase()}, semuanya memantul.`
    : n1 === n2 ? "Kedua medium sama: sinar lurus terus, tidak ada pembiasan."
    : n1 < n2 ? `Masuk ke medium lebih rapat: sinar dibelokkan mendekati garis normal (θ₂ ${num(theta2, 2)}° < θ₁ ${t1}°).`
    : `Masuk ke medium kurang rapat: sinar menjauhi normal (θ₂ ${num(theta2, 2)}° > θ₁ ${t1}°); naikkan θ₁ melewati ${num(tc!, 2)}° untuk melihat pemantulan sempurna.`;

  const ray = (x: number, y: number, rev?: boolean, w = 3, o = 1) => (
    <path d={rev ? `M${CX} ${CY}L${x} ${y}` : `M${x} ${y}L${CX} ${CY}`} stroke={RAY} strokeWidth={w} opacity={o} strokeLinecap="round" fill="none" strokeDasharray="7 7" className="sim-flow" />
  );

  return (
    <Frame title={title} hint="Pilih dua medium dan geser sudut datang: sinar membias, atau memantul sempurna bila melewati sudut kritis.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 210" role="img" aria-label={`Sinar dari ${MEDIA[i1].nama} ke ${MEDIA[i2].nama}, sudut datang ${t1} derajat, ${tir ? "dipantulkan sempurna" : `dibiaskan ${num(theta2, 2)} derajat`}`} className="h-auto w-full">
          <rect x="0" y="0" width="360" height={CY} fill={G} opacity={shade(n1)} />
          <rect x="0" y={CY} width="360" height={210 - CY} fill={G} opacity={shade(n2)} />
          <path d={`M0 ${CY}H360`} stroke="#e8efd6" strokeWidth="2" />
          <path d={`M${CX} 8V202`} stroke="#8a9171" strokeWidth="1.5" strokeDasharray="4 4" />
          <text x="6" y="18" fontSize="11" fill="#e8efd6" fontWeight="700">{MEDIA[i1].nama} (n₁ = {num(n1, 2)})</text>
          <text x="6" y="202" fontSize="11" fill="#e8efd6" fontWeight="700">{MEDIA[i2].nama} (n₂ = {num(n2, 2)})</text>
          <text x={CX + 4} y="18" fontSize="10" fill="#a3ab8f">normal</text>
          {ray(CX - L * sx, CY - L * cx)}
          {ray(CX + L * sx, CY - L * cx, true, 3, tir ? 1 : Math.max(0.25, R * 4))}
          {!tir && ray(CX + L * s2, CY + L * c2, true, 3, 1 - 0.5 * R)}
          <text x={CX - 52} y={CY - 30} fontSize="11" fill="#e8efd6" fontWeight="700">θ₁ {t1}°</text>
          {!tir && <text x={CX + 14} y={CY + 52} fontSize="11" fill="#e8efd6" fontWeight="700">θ₂ {num(theta2, 1)}°</text>}
        </svg>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="θ₂ (bias)" value={tir ? "tak ada" : `${num(theta2, 2)}°`} hot={tir} />
          <Readout label="Sudut kritis" value={tc === null ? "tak ada" : `${num(tc, 2)}°`} />
          <Readout label="Dipantulkan" value={`${num(R * 100, 1)}%`} hot={tir} />
        </div>
        <Status hot={tir}>{teks}</Status>
      </div>

      {([["Medium 1 (asal)", i1, setI1], ["Medium 2 (tujuan)", i2, setI2]] as const).map(([lab, v, set]) => (
        <div key={lab} className="mt-3">
          <p className="text-sm font-bold">{lab}</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {MEDIA.map((m, k) => <button key={m.id} type="button" aria-pressed={v === k} onClick={() => set(k)} className={simChip}>{m.nama} {num(m.n, 2)}</button>)}
          </div>
        </div>
      ))}
      <div className="mt-3"><Slider label="Sudut datang θ₁" text={`${t1}°`} value={t1} min={0} max={89} step={1} onChange={setT1} /></div>
      <p className="mt-2 text-sm text-zinc-400">n₁ sin θ₁ = n₂ sin θ₂: {num(n1, 2)} × sin {t1}° = <strong className="text-current">{num(n1 * Math.sin(rad(t1)), 3)}</strong> = {num(n2, 2)} × {tir ? <>sin θ₂ → sin θ₂ = <strong className="text-current">{num(sin2, 3)} &gt; 1</strong>, mustahil</> : <>sin {num(theta2, 2)}° = <strong className="text-current">{num(n2 * s2, 3)}</strong></>}</p>
    </Frame>
  );
}
