import { useState } from "react";
import Frame, { G, INK, reducedMotion, simChip } from "./Frame";
import { Readout, Status, range } from "./simKit";
import { num } from "../../../lib/sim/angka";
import { ELEKTRODA, NERNST, elektroda, pangkatQ, sel } from "../../../lib/sim/volta";

const KONS = [0.001, 0.01, 0.1, 0.5, 1, 2];
const LARUTAN: Record<string, string> = { Cu: "#3f8fd8", Ni: "#58b86e", Fe: "#b8c96a", Pb: "#cfd2d6", Zn: "#cfd2d6", Ag: "#cfd2d6", Mg: "#cfd2d6", Al: "#cfd2d6" };
const sg = (x: number) => (x >= 0 ? "+" : "") + num(x);
const g3 = (x: number) => String(Number(x.toPrecision(3))).replace(".", ",");
const kons = (c: number) => String(c).replace(".", ",");
const select = "min-h-11 w-full rounded-xl border-2 border-noir bg-zinc-800 px-3 text-sm font-bold";

export default function SelVolta({ title }: { title: string }) {
  const [kiri, setKiri] = useState("Zn");
  const [kanan, setKanan] = useState("Cu");
  const [nernst, setNernst] = useState(false);
  const [ik, setIk] = useState(4);
  const [ika, setIka] = useState(4);
  const ck = nernst ? KONS[ik] : 1, cka = nernst ? KONS[ika] : 1;
  const s = sel(kiri, kanan, ck, cka);
  const still = reducedMotion();
  const eK = elektroda(kiri), eR = elektroda(kanan);
  const anodaKiri = s ? s.anoda.id === kiri : true;
  const ax = anodaKiri ? 68 : 232, cx = anodaKiri ? 232 : 68;
  const PATH = `M${ax} 56V22H${cx}V56`;
  const E = s ? s.E : 0;
  const sisi = (e: typeof eK, x: number, c: number, peran: string) => {
    const anoda = s?.anoda.id === e.id;
    return (
      <g>
        <path d={`M${x - 50} 70V172H${x + 50}V70`} fill="none" stroke="#8a9171" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x={x - 48} y="92" width="96" height="78" fill={LARUTAN[e.id]} opacity={0.18 + Math.min(0.3, Math.log10(c * 1000 + 1) / 10)} />
        <rect x={x - (anoda ? 5 : 7)} y="48" width={anoda ? 10 : 14} height="104" rx="2" fill={e.warna} stroke={anoda ? "#ff6b4a" : G} strokeWidth="1.5" strokeDasharray={anoda ? "4 3" : undefined} />
        {[0, 1, 2].map((k) => (
          <text key={k} x={x + (anoda ? 16 : 20) + (k % 2) * 10} y={110 + k * 17} fontSize="9" fontWeight="700" fill={anoda ? "#ff6b4a" : "#8a9171"}>{anoda ? e.ion : e.logam}</text>
        ))}
        <text x={x} y="187" fontSize="11" fontWeight="800" textAnchor="middle" fill="#e8efd6">{e.logam} | {e.ion} {kons(c)} M</text>
        <text x={x} y="199" fontSize="10" fontWeight="700" textAnchor="middle" fill={anoda ? "#ff6b4a" : G}>{s ? peran : ""}</text>
      </g>
    );
  };

  return (
    <Frame title={title} hint="Pasangkan dua logam: elektron mengalir dari anoda (E° lebih kecil) ke katoda, dan voltmeter menunjukkan potensial selnya.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 300 204" role="img" aria-label={s ? `Sel volta ${s.notasi}, tegangan ${num(E)} volt, elektron mengalir dari ${s.anoda.logam} ke ${s.katoda.logam}` : "Pilih dua logam berbeda"} className="h-auto w-full">
          {/* jembatan garam */}
          <path d="M100 124V82H200V124" fill="none" stroke="#8a9171" strokeWidth="9" strokeLinejoin="round" />
          <path d="M100 124V82H200V124" fill="none" stroke="#2a2c25" strokeWidth="5" strokeLinejoin="round" />
          <text x="150" y="76" fontSize="9" textAnchor="middle" fill="#a3ab8f">jembatan garam KNO₃</text>
          {s && <text x="150" y="98" fontSize="9" textAnchor="middle" fill="#8a9171">{anodaKiri ? "K⁺ → · ← NO₃⁻" : "← K⁺ · NO₃⁻ →"}</text>}
          {/* beaker */}
          {sisi(eK, 68, ck, anodaKiri ? "ANODA (−)" : "KATODA (+)")}
          {sisi(eR, 232, cka, anodaKiri ? "KATODA (+)" : "ANODA (−)")}
          {/* kawat dan elektron */}
          <path d="M68 56V22H232V56" fill="none" stroke="#3b4326" strokeWidth="3" strokeLinejoin="round" />
          {s && Array.from({ length: 8 }, (_, k) => (
            <circle key={k} r="3" fill={G} cx={still ? ax + ((cx - ax) * (k + 0.5)) / 8 : undefined} cy={still ? 22 : undefined}>
              {!still && <animateMotion dur="4s" begin={`${-(k / 8) * 4}s`} repeatCount="indefinite" path={PATH} />}
            </circle>
          ))}
          <text x={anodaKiri ? 104 : 196} y="16" fontSize="10" fontWeight="800" textAnchor="middle" fill={G}>{s ? (anodaKiri ? "e⁻ →" : "← e⁻") : ""}</text>
          {/* voltmeter */}
          <circle cx="150" cy="22" r="19" fill={INK} stroke="#e8efd6" strokeWidth="2.2" />
          <text x="150" y="21" fontSize="11" fontWeight="800" textAnchor="middle" fill={G}>{num(E)}</text>
          <text x="150" y="33" fontSize="9" fontWeight="700" textAnchor="middle" fill="#a3ab8f">V</text>
        </svg>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="E°sel" value={s ? `${num(s.E0)} V` : "—"} />
          <Readout label={nernst ? "E sel (Nernst)" : "E sel"} value={`${num(E)} V`} />
          <Readout label="Elektron (n)" value={s ? String(s.n) : "—"} />
        </div>
        <Status>
          {s ? `${s.anoda.logam} (E° ${sg(s.anoda.E0)} V) lebih mudah teroksidasi daripada ${s.katoda.logam} (E° ${sg(s.katoda.E0)} V), jadi ${s.anoda.logam} menjadi anoda dan elektron mengalir dari ${s.anoda.logam} ke ${s.katoda.logam}.` : "Pilih dua logam yang berbeda untuk membentuk sel."}
        </Status>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {([["Setengah sel kiri", kiri, setKiri], ["Setengah sel kanan", kanan, setKanan]] as const).map(([label, val, set]) => (
          <label key={label} className="grid gap-1 text-sm font-bold">{label}
            <select value={val} onChange={(e) => set(e.target.value)} className={select}>
              {ELEKTRODA.map((e) => <option key={e.id} value={e.id}>{e.logam} / {e.ion} (E° {sg(e.E0)} V)</option>)}
            </select>
          </label>
        ))}
      </div>
      <div className="mt-3">
        <button type="button" aria-pressed={nernst} onClick={() => setNernst(!nernst)} className={`${simChip} bg-zinc-800`}>Konsentrasi bukan 1 M (Nernst)</button>
      </div>
      {nernst && (
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-bold">[{eK.ion}] = {kons(KONS[ik])} M
            <input type="range" min={0} max={KONS.length - 1} step={1} value={ik} onChange={(e) => setIk(+e.target.value)} className={range} />
          </label>
          <label className="grid gap-1 text-sm font-bold">[{eR.ion}] = {kons(KONS[ika])} M
            <input type="range" min={0} max={KONS.length - 1} step={1} value={ika} onChange={(e) => setIka(+e.target.value)} className={range} />
          </label>
        </div>
      )}
      {s && (
        <div className="mt-2 space-y-1 text-sm text-zinc-400">
          <p>Notasi sel: <strong className="text-current">{s.notasi}</strong></p>
          <p>Anoda: {s.setengahAnoda} · Katoda: {s.setengahKatoda}</p>
          <p>E°sel = E°katoda − E°anoda = ({sg(s.katoda.E0)}) − ({sg(s.anoda.E0)}) = <strong className="text-current">{sg(s.E0)} V</strong></p>
          {nernst && (
            <p>E = E° − ({num(NERNST, 4)}/{s.n}) log Q = {num(s.E0)} − ({num(NERNST, 4)}/{s.n}) log ({g3(s.Q)}) = <strong className="text-current">{num(s.E)} V</strong>, dengan Q = [{s.anoda.ion}]{pangkatQ(s.ka)} / [{s.katoda.ion}]{pangkatQ(s.kk)}</p>
          )}
        </div>
      )}
    </Frame>
  );
}
