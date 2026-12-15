import { useState } from "react";
import Frame, { G, Glow, reducedMotion, simGhost } from "./Frame";
import { Feedback, HOT, INKTEXT, MUTED, Readout } from "./Parts";
import { UNSUR } from "../../../lib/sim/kimia-data";
import { MAKS_E, MAKS_N, MAKS_P, atomUnsur, kulit, muatan, muatanTeks, nomorMassa, rapikan, status, umpanBalik, type Atom } from "../../../lib/sim/atom";

const CX = 150, CY = 150, R0 = 38, DR = 16;

export default function PembangunAtom({ title }: { title: string }) {
  const [a, setA] = useState<Atom>(atomUnsur(11));
  const set = (patch: Partial<Atom>) => setA((x) => rapikan({ ...x, ...patch }));
  const s = status(a), q = muatan(a), k = kulit(a), still = reducedMotion();
  const tone = q === 0 ? "info" : "good";

  return (
    <Frame title={title} hint="Atur jumlah proton, neutron, dan elektron: model Bohr, nomor massa, muatan, dan jenis ion atau isotopnya ikut berubah.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 300 300" role="img" aria-label={`Model Bohr ${s.nama}: ${a.p} proton, ${a.n} neutron, ${a.e} elektron, kulit ${k.join(", ") || "kosong"}`} className="mx-auto h-auto w-full max-w-[340px]">
          <Glow id="atomglow" />
          {k.map((n, i) => {
            const r = R0 + i * DR, valensi = i === k.length - 1;
            return (
              <g key={i}>
                <circle cx={CX} cy={CY} r={r} fill="none" stroke={valensi ? G : "#3b4326"} strokeWidth={valensi ? 2 : 1} strokeDasharray={valensi ? undefined : "3 4"} />
                <g>
                  {!still && <animateTransform attributeName="transform" type="rotate" from={`${i % 2 ? 360 : 0} ${CX} ${CY}`} to={`${i % 2 ? 0 : 360} ${CX} ${CY}`} dur={`${6 + i * 3}s`} repeatCount="indefinite" />}
                  {Array.from({ length: n }, (_, j) => {
                    const t = (j / n) * Math.PI * 2 - Math.PI / 2;
                    return <circle key={j} cx={CX + r * Math.cos(t)} cy={CY + r * Math.sin(t)} r={n > 24 ? 2.6 : 3.4} fill={valensi ? G : INKTEXT} filter={valensi ? "url(#atomglow)" : undefined} />;
                  })}
                </g>
              </g>
            );
          })}
          <circle cx={CX} cy={CY} r="26" fill="#12140d" stroke={HOT} strokeWidth="2" />
          <text x={CX} y={CY - 3} textAnchor="middle" fontSize="11" fontWeight="800" fill={HOT}>{a.p}p</text>
          <text x={CX} y={CY + 10} textAnchor="middle" fontSize="11" fontWeight="800" fill="#8ecbff">{a.n}n</text>
          <text x="8" y="292" fontSize="10" fill={MUTED}>kulit terluar (valensi) disorot hijau{k.length ? `: ${k.at(-1)} e⁻` : ""}</text>
        </svg>

        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Nomor massa (A)" value={String(nomorMassa(a))} />
          <Readout label="Muatan" value={muatanTeks(q)} hot={q !== 0} />
          <Readout label="Kulit" value={k.join(" · ") || "—"} />
        </div>
        <div className="mt-2 flex items-center gap-3 rounded-xl bg-[#1d2213] px-3 py-2">
          <span className="relative inline-flex items-center text-3xl font-extrabold" style={{ color: G }} aria-label={`isotop ${s.nuklida}`}>
            <span className="mr-1 flex flex-col text-xs leading-tight"><span>{s.massa}</span><span>{a.p}</span></span>
            {s.simbol}
            {q !== 0 && <sup className="text-sm">{muatanTeks(q)}</sup>}
          </span>
          <p className="text-sm text-zinc-300">{s.nuklida} · {s.jenis === "netral" ? "atom netral" : s.jenis === "kation" ? "kation" : "anion"} · isotop {s.isotop}</p>
        </div>
        <Feedback tone={tone}>{umpanBalik(a)}</Feedback>
      </div>

      <div className="mt-4 grid gap-3">
        <label className="grid gap-1 text-sm font-bold">Pilih unsur
          <select value={a.p} onChange={(e) => setA(atomUnsur(+e.target.value))} className="min-h-11 rounded-xl border-2 border-zinc-700 bg-zinc-900 px-3 text-base">
            {UNSUR.map((u) => <option key={u.z} value={u.z}>{u.z} · {u.simbol} · {u.nama}</option>)}
          </select>
        </label>
        <div className="grid gap-2 sm:grid-cols-3">
          <Step label="Proton" v={a.p} max={MAKS_P} min={1} on={(p) => set({ p })} />
          <Step label="Neutron" v={a.n} max={MAKS_N} min={0} on={(n) => set({ n })} />
          <Step label="Elektron" v={a.e} max={MAKS_E} min={0} on={(e) => set({ e })} />
        </div>
        <button type="button" onClick={() => setA(atomUnsur(a.p))} className={simGhost}>Kembalikan ke atom netral {s.simbol}</button>
      </div>
    </Frame>
  );
}

function Step({ label, v, min, max, on }: { label: string; v: number; min: number; max: number; on: (x: number) => void }) {
  const b = "inline-flex size-11 items-center justify-center rounded-full border-2 border-noir bg-zinc-800 text-xl font-bold disabled:opacity-40";
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl bg-zinc-800 px-2 py-1">
      <button type="button" className={b} disabled={v <= min} onClick={() => on(v - 1)} aria-label={`Kurangi ${label.toLowerCase()}`}>−</button>
      <p className="text-center text-sm font-bold">{label}<span className="block text-xl font-extrabold">{v}</span></p>
      <button type="button" className={b} disabled={v >= max} onClick={() => on(v + 1)} aria-label={`Tambah ${label.toLowerCase()}`}>+</button>
    </div>
  );
}
