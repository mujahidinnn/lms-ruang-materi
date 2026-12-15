/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useRef, useState } from "react";
import Frame, { G, INK, reducedMotion, simButton, simChip, simGhost } from "./Frame";
import { Readout, Slider, Status } from "./FisikaKit";
import { useFixedStep } from "./useFixedStep";
import { num } from "../../../lib/sim/angka";
import { PAPAN, TANTANGAN, g, hitung, inersia, langkah, pusatMassa, seimbang, sudutSetimbang, torsi, type Beban, type Papan } from "../../../lib/sim/torsi";

type Mode = "bebas" | "tantangan" | "pusat";
const SC = 55; // px per meter
const PX = 180, PY = 150;

export default function TorsiSeimbang({ title }: { title: string }) {
  const [mode, setMode] = useState<Mode>("bebas");
  const [loads, setLoads] = useState<Beban[]>([{ m: 3, x: -2 }, { m: 4, x: 1 }, { m: 0, x: 1.5 }]);
  const [ti, setTi] = useState(0);
  const [x2, setX2] = useState(0.5);
  const [p, setP] = useState(0.5);
  const still = typeof window !== "undefined" && reducedMotion();

  const tt = TANTANGAN[ti];
  const pv = mode === "pusat" ? p : 0;
  const beban: Beban[] = mode === "tantangan" ? [tt.tetap, { m: tt.diberi, x: x2 }] : loads;
  const papan = mode === "pusat";
  const h = hitung(beban, pv, papan);
  const I = inersia(beban, pv);
  const cm = pusatMassa(beban, papan);

  const ref = useRef<Papan>({ th: 0, w: 0 });
  useFixedStep(!still, 1 / 60, (dt) => { ref.current = langkah(ref.current, h.bersih, I, dt); });
  const th = still ? sudutSetimbang(h.bersih) : ref.current.th;

  const ok = seimbang(h.bersih);
  const menang = mode === "tantangan" && ok;
  const setLoad = (i: number, patch: Partial<Beban>) => setLoads(loads.map((b, k) => (k === i ? { ...b, ...patch } : b)));
  const pesan = menang
    ? `Berhasil! m·d kiri = m·d kanan, torsi kiri dan kanan sama-sama ${num(h.kiri, 1)} N·m.`
    : ok
      ? `Seimbang: torsi kiri = torsi kanan = ${num(h.kiri, 1)} N·m, papan datar.`
      : `Torsi ${h.bersih > 0 ? "kanan" : "kiri"} lebih besar ${num(Math.abs(h.bersih), 1)} N·m: sisi ${h.bersih > 0 ? "kanan" : "kiri"} turun.${mode === "tantangan" ? " Geser beban hingga seimbang." : ""}`;
  const aktif = beban.map((b, i) => ({ ...b, i })).filter((b) => b.m > 0);
  const u = (x: number) => PX + (x - pv) * SC;

  return (
    <Frame title={title} hint="Taruh beban di kiri dan kanan: papan hanya datar bila torsi kedua sisi sama besar.">
      <div className="sim-stage p-3 sm:p-4">
        <svg viewBox="0 0 360 200" role="img" aria-label={`Papan jungkat-jungkit, torsi kiri ${num(h.kiri, 1)} N·m, kanan ${num(h.kanan, 1)} N·m, miring ${num(Math.abs((th * 180) / Math.PI), 1)} derajat`} className="h-auto w-full">
          <path d={`M${PX} ${PY - 2}L${PX - 16} 188H${PX + 16}Z`} fill="#3b4326" stroke="#e8efd6" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M20 188H340" stroke="#3b4326" strokeWidth="3" />
          <g transform={`rotate(${(th * 180) / Math.PI} ${PX} ${PY})`}>
            <rect x={u(-2) - 6} y={PY - 10} width={4 * SC + 12} height="8" rx="2" fill="#2a2c25" stroke={G} strokeWidth="1.5" />
            {[-2, -1, 0, 1, 2].map((x) => <path key={x} d={`M${u(x)} ${PY - 2}v-4`} stroke="#8a9171" strokeWidth="1" />)}
            {aktif.map((b) => {
              const w = 16 + b.m * 2.6, hh = 12 + b.m * 2.6;
              return (
                <g key={b.i}>
                  <rect x={u(b.x) - w / 2} y={PY - 10 - hh} width={w} height={hh} rx="3" fill={b.x < 0 ? "#7fc4ff" : "#ff9d4a"} stroke={INK} strokeWidth="1.5" />
                  <text x={u(b.x)} y={PY - 14 - hh / 2 + 6} fontSize="10" fontWeight="700" textAnchor="middle" fill={INK}>{num(b.m, b.m % 1 ? 1 : 0)}</text>
                </g>
              );
            })}
            {papan && <circle cx={u(0)} cy={PY - 6} r="3" fill="#e8efd6" />}
            {papan && <path d={`M${u(cm)} ${PY + 2}l-5 9h10z`} fill="#ff6b4a" />}
          </g>
          <circle cx={PX} cy={PY} r="4" fill={G} />
          <text x="8" y="14" fontSize="10" fill="#8a9171">kiri</text>
          <text x="352" y="14" fontSize="10" textAnchor="end" fill="#8a9171">kanan</text>
          {papan && <text x="180" y="14" fontSize="10" textAnchor="middle" fill="#ff6b4a">▲ pusat massa</text>}
        </svg>
        <div className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <Readout label="Torsi kiri" value={`${num(h.kiri, 1)} N·m`} />
          <Readout label="Torsi kanan" value={`${num(h.kanan, 1)} N·m`} />
          <Readout label="Torsi bersih" value={`${num(h.bersih, 1)} N·m`} hot={!ok} />
          <Readout label={papan ? "Pusat massa" : "Miring"} value={papan ? `${num(cm, 2)} m` : `${num(Math.abs((th * 180) / Math.PI), 1)}°`} />
        </div>
        <Status hot={!ok && !menang}>{pesan}</Status>
      </div>

      <div className="mt-4 flex flex-wrap gap-1" role="group" aria-label="Mode">
        {([["bebas", "Bebas"], ["tantangan", "Tantangan"], ["pusat", "Pusat massa"]] as const).map(([k, n]) => (
          <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} className={simChip}>{n}</button>
        ))}
      </div>

      {mode === "tantangan" ? (
        <div className="mt-3 grid gap-3">
          <p className="text-sm text-zinc-300">Beban tetap {tt.tetap.m} kg di {num(Math.abs(tt.tetap.x), 1)} m sisi kiri. Letakkan beban {tt.diberi} kg agar seimbang.</p>
          <Slider label={`Posisi beban ${tt.diberi} kg`} text={`${num(x2, 1)} m`} value={x2} min={-2} max={2} step={0.1} onChange={setX2} />
          <button type="button" onClick={() => { setTi((ti + 1) % TANTANGAN.length); setX2(0.5); }} className={`${menang ? simButton : simGhost} w-fit`}>Tantangan berikutnya</button>
        </div>
      ) : (
        <div className="mt-3 grid gap-3">
          {loads.map((b, i) => (
            <div key={i} className="grid gap-2 rounded-xl bg-zinc-800 p-3 sm:grid-cols-2">
              <Slider label={`Massa beban ${i + 1}`} text={b.m ? `${num(b.m, 1)} kg` : "tidak ada"} value={b.m} min={0} max={10} step={0.5} onChange={(m) => setLoad(i, { m })} />
              <Slider label={`Posisi beban ${i + 1}`} text={`${num(b.x, 1)} m`} value={b.x} min={-2} max={2} step={0.1} onChange={(x) => setLoad(i, { x })} />
            </div>
          ))}
          {mode === "pusat" && <Slider label="Titik tumpu" text={`${num(p, 1)} m dari pusat papan`} value={p} min={-1} max={1} step={0.1} onChange={setP} />}
          {mode === "pusat" && <p className="text-sm text-zinc-400">Papan {PAPAN.massa} kg (berat di pusat papan) ikut menghasilkan torsi. Papan seimbang bila tumpu ada di pusat massa gabungan.</p>}
        </div>
      )}

      <div className="mt-3 grid gap-1 text-sm text-zinc-400">
        <p>τ = F · d = m · g · d, dengan g = {num(g, 1)} m/s²</p>
        {aktif.map((b) => <p key={b.i}>Beban {b.i + 1}: {num(b.m, 1)} × {num(g, 1)} × {num(Math.abs(b.x - pv), 1)} = <strong className="text-current">{num(Math.abs(torsi(b.m, b.x - pv)), 1)} N·m</strong> ({b.x - pv < 0 ? "kiri" : "kanan"})</p>)}
        <p>τ bersih = kanan − kiri = {num(h.kanan, 1)} − {num(h.kiri, 1)} = <strong className="text-current">{num(h.bersih, 1)} N·m</strong></p>
      </div>
    </Frame>
  );
}
