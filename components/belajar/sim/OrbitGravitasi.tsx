/* eslint-disable react-hooks/set-state-in-effect -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useEffect, useMemo, useRef, useState } from "react";
import Frame, { G, Glow, INK, reducedMotion, simButton, simChip, simGhost } from "./Frame";
import { Readout, Slider, Status } from "./FisikaKit";
import { Arrow } from "./Parts";
import { useFixedStep } from "./useFixedStep";
import { num } from "../../../lib/sim/angka";
import { G as GK, SISTEM, awal, elemen, gaya, ilmiah, jarak, langkah, laju, luasSapuan, periodeLingkaran, vLepas, vLingkaran, type Keadaan } from "../../../lib/sim/orbit";

const SUB = 24; // sub-langkah leapfrog per frame
const KEEP = 2400; // titik jejak yang disimpan
const NW_MAKS = 600; // frame maksimum per sapuan agar tersimpan di jejak
const CX = 180, CY = 150;

type Pt = { x: number; y: number };
type Run = { s: Keadaan; n: number; pts: Pt[]; base: number; wA: Pt[] | null; crash: boolean };

const baru = (GM: number, r: number, f: number): Run => {
  const s = awal(GM, r, f);
  return { s, n: 0, pts: [{ x: s.x, y: s.y }], base: 0, wA: null, crash: false };
};

export default function OrbitGravitasi({ title }: { title: string }) {
  const [si, setSi] = useState(0);
  const sys = SISTEM[si];
  const [r, setR] = useState(sys.rDef);
  const [f, setF] = useState(1);
  const [run, setRun] = useState(false);
  const [sapu, setSapu] = useState(false);
  const GM = GK * sys.M;
  const r0 = r * sys.unit;

  const info = useMemo(() => {
    const e = elemen(awal(GM, r0, f), GM);
    const dt = periodeLingkaran(GM, r0) / 360; // 1 putaran lingkaran = 6 s
    const nw = Number.isFinite(e.periode) ? Math.round(e.periode / dt / 12) : 0;
    const viewR = Math.min(6 * r0, Math.max(1.3 * r0, Number.isFinite(e.apo) ? 1.12 * e.apo : 4 * r0));
    return { e, dt, nw, viewR, sc: 135 / viewR };
  }, [GM, r0, f]);
  const { e, dt, nw, sc } = info;
  const bisaSapu = nw >= 4 && nw <= NW_MAKS;

  const ref = useRef<Run>(baru(GM, r0, f));
  const tick = () => {
    const R = ref.current;
    if (R.crash) return false;
    for (let i = 0; i < SUB; i++) {
      R.s = langkah(R.s, GM, dt / SUB);
      if (jarak(R.s) < sys.radius) { R.crash = true; break; }
    }
    R.n++;
    R.pts.push({ x: R.s.x, y: R.s.y });
    if (R.pts.length > KEEP) { R.pts.shift(); R.base++; }
    if (bisaSapu && R.n === nw) R.wA = R.pts.slice(0, nw + 1);
    if (R.crash) { setRun(false); return false; }
  };
  const redraw = useFixedStep(run, 1 / 60, tick);

  useEffect(() => { if (!reducedMotion()) setRun(true); }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- dependensi turunan sudah tercakup
  useEffect(() => { ref.current = baru(GM, r0, f); if (!reducedMotion()) setRun(true); redraw(); }, [GM, r0, f]);

  const ulang = () => { ref.current = baru(GM, r0, f); setRun(!reducedMotion()); redraw(); };
  const maju = () => { for (let i = 0; i < 12; i++) if (tick() === false) break; redraw(); };
  const pilihSistem = (i: number) => { setSi(i); setR(SISTEM[i].rDef); setF(1); };

  const R = ref.current;
  const s = R.s;
  const rr = jarak(s), v = laju(s);
  const sx = (p: Pt) => `${(CX + p.x * sc).toFixed(1)} ${(CY - p.y * sc).toFixed(1)}`;
  const jejak = "M" + R.pts.map(sx).join("L");
  const k = Math.floor(R.n / (nw || 1)) - 1;
  const wB = sapu && bisaSapu && k >= 1 && k * nw - R.base >= 0 ? R.pts.slice(k * nw - R.base, (k + 1) * nw - R.base + 1) : null;
  const wA = sapu && bisaSapu ? R.wA : null;
  const poli = (p: Pt[]) => `M${CX} ${CY}L` + p.map(sx).join("L") + "Z";
  const nv = v || 1;
  const vc = vLingkaran(GM, rr), ve = vLepas(GM, rr);
  const F = gaya(sys.M, sys.m, rr);
  const kmR = (x: number) => (sys.unit === 1e3 ? num(x / 1e3, 0) + " km" : num(x / 1e9, 1) + " juta km");
  const kmS = (x: number) => num(x / 1e3, 2) + " km/s";
  const body = sys.id === "bumi" ? "#6aa7d8" : "#ffc94a";
  const rad = Math.max(sys.radius * sc, 6);

  const pesan = R.crash
    ? { t: `${sys.satelit[0].toUpperCase() + sys.satelit.slice(1)} menabrak ${sys.pusat}: kecepatan awal terlalu kecil. Naikkan v₀ atau jarak.`, hot: true }
    : e.jenis === "lepas"
      ? { t: `v₀ ≥ √2 · v lingkaran: energi total ≥ 0, lintasan terbuka dan ${sys.satelit} lolos dari gravitasi ${sys.pusat}.` }
      : e.jenis === "lingkaran"
        ? { t: "Kecepatan pas √(GM/r): gaya gravitasi tepat jadi gaya sentripetal, lintasan lingkaran." }
        : f < 1
          ? { t: `v₀ lebih kecil dari kecepatan lingkaran: ${sys.satelit} jatuh mendekat, lintasan elips dengan titik terdekat lebih kecil dari r.` }
          : { t: `v₀ lebih besar dari kecepatan lingkaran tapi di bawah kecepatan lepas: lintasan elips memanjang (e = ${num(e.e, 2)}), energi total masih negatif.` };
  const luasA = wA ? luasSapuan(wA) : 0, luasB = wB ? luasSapuan(wB) : 0;

  return (
    <Frame title={title} hint="Atur jarak dan kecepatan awal: satelit mengorbit lingkaran, elips, atau lepas dari gravitasi.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 300" role="img" aria-label={`Orbit ${sys.nama}: jarak ${kmR(rr)}, kecepatan ${kmS(v)}, lintasan ${e.jenis}`} className="h-auto w-full">
          <Glow id="orbglow" />
          {wA && <path d={poli(wA)} fill={G} opacity="0.35" stroke={G} strokeWidth="1" />}
          {wB && <path d={poli(wB)} fill="#ff9d4a" opacity="0.35" stroke="#ff9d4a" strokeWidth="1" />}
          <path d={jejak} fill="none" stroke={G} strokeWidth="1.6" opacity="0.65" strokeLinejoin="round" />
          <circle cx={CX} cy={CY} r={rad} fill={body} filter="url(#orbglow)" />
          <circle cx={CX} cy={CY} r={rad} fill="none" stroke={INK} strokeWidth="1" opacity="0.4" />
          <text x={CX} y={CY + rad + 12} fontSize="10" textAnchor="middle" fill="#8a9171">{sys.pusat}</text>
          {!R.crash && (
            <g>
              <Arrow x1={CX + s.x * sc} y1={CY - s.y * sc} x2={CX + s.x * sc + (s.vx / nv) * 28} y2={CY - s.y * sc - (s.vy / nv) * 28} color="#ff9d4a" />
              <Arrow x1={CX + s.x * sc} y1={CY - s.y * sc} x2={CX + s.x * sc - (s.x / rr) * 22} y2={CY - s.y * sc + (s.y / rr) * 22} color="#7fc4ff" />
              <circle cx={CX + s.x * sc} cy={CY - s.y * sc} r="5" fill="#e8efd6" stroke={INK} strokeWidth="1.5" />
            </g>
          )}
          <text x="8" y="292" fontSize="10" fill="#8a9171">
            <tspan fill="#ff9d4a">▬ kecepatan</tspan>  <tspan fill="#7fc4ff">▬ gravitasi</tspan>
          </text>
        </svg>

        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 text-center">
          <Readout label="Jarak (r)" value={kmR(rr)} />
          <Readout label="Kecepatan (v)" value={kmS(v)} />
          <Readout label="Gaya (F)" value={`${ilmiah(F)} N`} />
          <Readout label="v lingkaran" value={kmS(vc)} />
          <Readout label="v lepas (√2·v)" value={kmS(ve)} />
          <Readout label="Lintasan" value={R.crash ? "jatuh" : e.jenis} hot={R.crash} />
        </div>
        <Status hot={pesan.hot}>{pesan.t}</Status>
        {sapu && wA && (
          <p className="mt-2 text-xs text-zinc-400">
            Hukum Kepler 2: dua sapuan dengan selang waktu sama
            {wB ? <>, luasnya A₂ / A₁ = <strong className="text-current">{num(luasB / luasA, 2)}</strong> (hijau dan oranye).</> : ": tunggu sapuan kedua selesai."}
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-1" role="group" aria-label="Sistem">
        {SISTEM.map((x, i) => <button key={x.id} type="button" aria-pressed={si === i} onClick={() => pilihSistem(i)} className={simChip}>{x.nama}</button>)}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Jarak awal (r)" text={`${num(r, 0)} ${sys.satuan}`} value={r} min={sys.rMin} max={sys.rMax} step={sys.rStep} onChange={setR} />
        <Slider label="Kecepatan awal (v₀)" text={`${num(f, 2)} × v lingkaran = ${kmS(f * vLingkaran(GM, r0))}`} value={f} min={0.5} max={1.6} step={0.05} onChange={setF} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {[["Orbit lingkaran", 1], ["Elips", 1.25], ["Lepas", 1.5]].map(([n, v]) => (
          <button key={n} type="button" onClick={() => setF(+v)} className={simGhost}>{n}</button>
        ))}
        <button type="button" onClick={() => setRun(!run)} className={simButton}>{run ? "Jeda" : "Putar"}</button>
        <button type="button" onClick={maju} disabled={run} className={simGhost}>Langkah</button>
        <button type="button" onClick={ulang} className={simGhost}>Ulangi</button>
        <button type="button" aria-pressed={sapu} disabled={!bisaSapu} onClick={() => setSapu(!sapu)} title={bisaSapu ? undefined : "Tersedia untuk orbit terikat yang tidak terlalu panjang"} className={simGhost + " aria-pressed:bg-matcha-300 aria-pressed:text-noir"}>Tandai luas sapuan</button>
      </div>
      <p className="mt-3 text-sm text-zinc-400">
        F = G·M·m / r² = {ilmiah(GK, 3)} · {ilmiah(sys.M, 2)} · {ilmiah(sys.m, 2)} / ({ilmiah(rr, 2)})² = <strong className="text-current">{ilmiah(F)} N</strong>
      </p>
      <p className="mt-1 text-sm text-zinc-400">
        v = √(GM/r) = <strong className="text-current">{kmS(vc)}</strong>; v lepas = √2 · v = <strong className="text-current">{kmS(ve)}</strong>
      </p>
    </Frame>
  );
}
