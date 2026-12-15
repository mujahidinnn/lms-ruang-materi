import { useState } from "react";
import Frame, { G, simChip, simGhost } from "./Frame";
import { Readout, Slider, Status } from "./FisikaKit";
import { JENIS, bayangan, isMirror, signedF, sinar, type Jenis } from "../../../lib/sim/lensa";
import { num } from "../../../lib/sim/angka";

const K = 4, CX = 200, CY = 100, H = 5, ORANGE = "#ffcf5a", COL = ["#ff8a6b", "#7ad3ff", "#e8efd6"];
const X = (x: number) => CX + x * K, Y = (y: number) => CY - y * K;

export default function LensaCermin({ title }: { title: string }) {
  const [jenis, setJenis] = useState<Jenis>("lensa-cembung");
  const [fa, setFa] = useState(10);
  const [s, setS] = useState(30);
  const f = signedF(jenis, fa);
  const mirror = isMirror(jenis);
  const b = bayangan(f, s);
  const rays = sinar(jenis, f, s, H);
  const dir = mirror ? -1 : 1;
  const xi = b.inf ? 0 : dir * b.sp;
  const yi = b.inf ? 0 : b.m * H;
  const fPts = mirror ? [-f] : [-fa, fa];

  const teks = b.inf ? "Benda tepat di titik fokus: sinar keluar sejajar, bayangan di tak hingga (sinar ketiga tak bisa digambar)."
    : `Bayangan ${b.nyata ? "nyata" : "maya"}, ${b.tegak ? "tegak" : "terbalik"}, ${b.ukuran} (M = ${num(b.m, 2)}), ${num(Math.abs(b.sp), 1)} cm ${mirror ? (b.nyata ? "di depan" : "di belakang") : b.nyata ? "di seberang" : "di sisi yang sama dengan"} ${mirror ? "cermin" : "lensa"}${mirror || b.nyata ? "" : " dan benda"}.`;

  const elemen = jenis === "lensa-cembung" ? `M${CX} 15Q${CX + 16} 100 ${CX} 185Q${CX - 16} 100 ${CX} 15Z`
    : jenis === "lensa-cekung" ? `M${CX - 8} 15Q${CX + 2} 100 ${CX - 8} 185L${CX + 8} 185Q${CX - 2} 100 ${CX + 8} 15Z`
    : jenis === "cermin-cekung" ? `M${CX - 10} 15Q${CX + 10} 100 ${CX - 10} 185` : `M${CX + 10} 15Q${CX - 10} 100 ${CX + 10} 185`;

  return (
    <Frame title={title} hint="Pilih lensa atau cermin, atur fokus lalu geser benda: tiga sinar istimewa menunjukkan di mana dan seperti apa bayangannya.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 200" role="img" aria-label={`${JENIS.find((j) => j.id === jenis)!.nama} f ${fa} cm, benda ${s} cm; ${b.inf ? "bayangan di tak hingga" : `bayangan ${b.nyata ? "nyata" : "maya"} ${b.tegak ? "tegak" : "terbalik"}, M ${num(b.m, 2)}`}`} className="h-auto w-full">
          <path d={`M0 ${CY}H360`} stroke="#3b4326" strokeWidth="1.5" />
          {mirror ? <path d={elemen} fill="none" stroke="#e8efd6" strokeWidth="4" strokeLinecap="round" /> : <path d={elemen} fill="#7ad3ff" fillOpacity="0.25" stroke="#e8efd6" strokeWidth="2.5" />}
          {fPts.map((p) => <g key={p}><circle cx={X(p)} cy={CY} r="3" fill="#e8efd6" /><text x={X(p)} y={CY + 16} fontSize="10" textAnchor="middle" fill="#a3ab8f">F</text></g>)}
          <svg x="0" y="0" width="360" height="200" viewBox="0 0 360 200" overflow="hidden">
            {rays.map((r, i) => {
              const n = Math.hypot(...r.out), e = [r.p[0] + (r.out[0] / n) * 120, r.p[1] + (r.out[1] / n) * 120];
              const virt = !b.inf && !b.nyata;
              return (
                <g key={i} stroke={COL[i]} strokeWidth="1.6" fill="none">
                  <path d={`M${X(r.tip[0])} ${Y(r.tip[1])}L${X(r.p[0])} ${Y(r.p[1])}L${X(e[0])} ${Y(e[1])}`} />
                  {virt && <path d={`M${X(r.p[0])} ${Y(r.p[1])}L${X(xi)} ${Y(yi)}`} strokeDasharray="4 4" opacity="0.8" />}
                </g>
              );
            })}
          </svg>
          <path d={`M${X(-s)} ${CY}V${Y(H)}m-4 5 4-6 4 6`} stroke={G} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {!b.inf && <path d={`M${X(xi)} ${CY}V${Y(yi)}m-4 ${yi >= 0 ? 5 : -5} 4 ${yi >= 0 ? -6 : 6} 4 ${yi >= 0 ? 6 : -6}`} stroke={ORANGE} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={b.nyata ? undefined : "5 4"} />}
        </svg>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Jarak bayangan s′" value={b.inf ? "∞" : `${num(b.sp, 1)} cm`} />
          <Readout label="Perbesaran M" value={b.inf ? "∞" : num(b.m, 2)} />
          <Readout label="Bayangan" value={b.inf ? "tak ada" : `${b.nyata ? "nyata" : "maya"}, ${b.tegak ? "tegak" : "terbalik"}`} />
        </div>
        <Status hot={b.inf}>{teks}</Status>
      </div>

      <div className="mt-3 flex flex-wrap gap-1">
        {JENIS.map((j) => <button key={j.id} type="button" aria-pressed={jenis === j.id} onClick={() => setJenis(j.id)} className={simChip}>{j.nama}</button>)}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Jarak fokus |f|" text={`${fa} cm`} value={fa} min={5} max={20} step={1} onChange={setFa} />
        <Slider label="Jarak benda s" text={`${num(s, 1)} cm`} value={s} min={2} max={40} step={0.5} onChange={setS} />
      </div>
      <button type="button" className={`${simGhost} mt-3`} onClick={() => setS(fa)}>Taruh benda di F</button>
      <p className="mt-2 text-sm text-zinc-400">1/f = 1/s + 1/s′: 1/{num(f, 0)} = 1/{num(s, 1)} + 1/s′ {b.inf ? <>⇒ s′ = <strong className="text-current">∞</strong></> : <>⇒ s′ = <strong className="text-current">{num(b.sp, 2)} cm</strong>; M = −s′/s = −({num(b.sp, 2)})/{num(s, 1)} = <strong className="text-current">{num(b.m, 2)}</strong></>} (f {f > 0 ? "positif: konvergen" : "negatif: divergen"})</p>
    </Frame>
  );
}
