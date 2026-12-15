import { useState } from "react";
import Frame, { G, simChip } from "./Frame";
import { Readout, Status, range } from "./simKit";
import { num } from "../../../lib/sim/angka";
import { subskrip } from "../../../lib/sim/molekul";
import { GUGUS, JENIS, MAKS_C, RUMUS_UMUM, hidrogen, kondensasi, minC, mr, rumusMolekul, varian } from "../../../lib/sim/hidrokarbon";
import type { Jenis, Struktur } from "../../../lib/sim/hidrokarbon";

type Pt = { x: number; y: number };
const W = 300, H = 120;

// Kerangka zig-zag; ikatan rangkap tiga dan tetangganya dibuat lurus (C-C≡C-C segaris).
function tata(s: Struktur) {
  const m = s.cabang.length, rad = (d: number) => (d * Math.PI) / 180;
  const pts: Pt[] = [{ x: 0, y: 0 }];
  s.ikatan.forEach((o, i) => {
    const lurus = o === 3 || s.ikatan[i - 1] === 3 || s.ikatan[i + 1] === 3;
    const a = lurus ? 0 : i % 2 === 0 ? 30 : -30;
    const p = pts[i];
    pts.push({ x: p.x + Math.cos(rad(a)), y: p.y - Math.sin(rad(a)) });
  });
  const ujung: { dari: number; ke: Pt }[] = [];
  s.cabang.forEach((c, i) => {
    if (!c) return;
    const v = pts[i], a = pts[i - 1], b = pts[i + 1];
    let ox = 2 * v.x - a.x - b.x, oy = 2 * v.y - a.y - b.y;
    const n = Math.hypot(ox, oy) || 1; ox /= n; oy /= n;
    const sudut = c === 1 ? [0] : [-35, 35];
    sudut.forEach((d) => ujung.push({ dari: i, ke: { x: v.x + ox * Math.cos(rad(d)) - oy * Math.sin(rad(d)), y: v.y + ox * Math.sin(rad(d)) + oy * Math.cos(rad(d)) } }));
  });
  const semua = [...pts, ...ujung.map((u) => u.ke)];
  const x0 = Math.min(...semua.map((p) => p.x)), x1 = Math.max(...semua.map((p) => p.x));
  const y0 = Math.min(...semua.map((p) => p.y)), y1 = Math.max(...semua.map((p) => p.y));
  const k = Math.min(38, (W - 50) / Math.max(x1 - x0, 0.01), (H - 50) / Math.max(y1 - y0, 0.01));
  const T = (p: Pt) => ({ x: W / 2 + (p.x - (x0 + x1) / 2) * k, y: H / 2 + (p.y - (y0 + y1) / 2) * k });
  return { m, pts: pts.map(T), ujung: ujung.map((u) => ({ dari: u.dari, ke: T(u.ke) })) };
}

function Garis({ a, b, orde }: { a: Pt; b: Pt; orde: number }) {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / d, ny = (b.x - a.x) / d;
  const offs = orde === 1 ? [0] : orde === 2 ? [-2.6, 2.6] : [-3.6, 0, 3.6];
  return <g stroke="#e8efd6" strokeWidth="2.4" strokeLinecap="round">{offs.map((o) => <line key={o} x1={a.x + nx * o} y1={a.y + ny * o} x2={b.x + nx * o} y2={b.y + ny * o} />)}</g>;
}

export default function Hidrokarbon({ title }: { title: string }) {
  const [tab, setTab] = useState<"hc" | "gugus">("hc");
  const [jenis, setJenis] = useState<Jenis>("alkana");
  const [n, setN] = useState(4);
  const [vi, setVi] = useState(0);
  const [gid, setGid] = useState("alkohol");
  const vs = varian(jenis, n), v = vs[Math.min(vi, vs.length - 1)];
  const t = tata(v.struktur);
  const g = GUGUS.find((x) => x.id === gid)!;
  const rm = rumusMolekul(jenis, n), h = hidrogen(jenis, n);
  const ket = jenis === "alkana" ? "jenuh, semua ikatan C–C tunggal" : jenis === "alkena" ? "tak jenuh, ada satu ikatan rangkap dua C=C" : "tak jenuh, ada satu ikatan rangkap tiga C≡C";
  const nm = v.nama[0].toUpperCase() + v.nama.slice(1);

  return (
    <Frame title={title} hint="Atur jenis ikatan dan jumlah karbon untuk melihat rumus, nama IUPAC, dan strukturnya; buka tab gugus fungsi untuk senyawa turunannya.">
      <div className="mb-3 flex gap-1 rounded-full bg-zinc-800 p-1" role="group" aria-label="Bagian">
        {([["hc", "Hidrokarbon"], ["gugus", "Gugus fungsi"]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`${simChip} flex-1`}>{l}</button>)}
      </div>

      {tab === "hc" ? (
        <>
          <div className="mb-3 flex gap-1 rounded-full bg-zinc-800 p-1" role="group" aria-label="Jenis hidrokarbon">
            {JENIS.map((j) => <button key={j} type="button" aria-pressed={jenis === j} onClick={() => { setJenis(j); setN(Math.max(n, minC(j))); setVi(0); }} className={`${simChip} flex-1 !px-2 capitalize`}>{j}</button>)}
          </div>
          <div className="sim-stage p-3 sm:p-4">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Struktur kerangka ${v.nama}`} className="h-auto w-full">
              {t.ujung.map((u, i) => <Garis key={`u${i}`} a={t.pts[u.dari]} b={u.ke} orde={1} />)}
              {t.pts.slice(1).map((p, i) => <Garis key={i} a={t.pts[i]} b={p} orde={v.struktur.ikatan[i]} />)}
              {t.pts.map((p, i) => (
                <g key={i}>
                  <circle cx={p.x} cy={p.y} r="3" fill={G} />
                </g>
              ))}
              {t.pts.map((p, i) => n > 1 && <text key={`n${i}`} x={p.x} y={p.y - 8} fontSize="9" textAnchor="middle" fill="#8a9171">{i + 1}</text>)}
              {t.ujung.map((u, i) => <circle key={`d${i}`} cx={u.ke.x} cy={u.ke.y} r="3" fill="#a3ab8f" />)}
            </svg>
            <p className="text-center text-[11px] text-zinc-400">Setiap sudut dan ujung garis adalah atom C (hijau = rantai utama, angka = nomor karbon); atom H tidak digambar.</p>
            <p className="mt-2 break-words text-center text-base font-extrabold" style={{ color: G }}>{nm}{v.trivial ? ` (${v.trivial})` : ""}</p>
            <p className="mt-1 break-words text-center font-mono text-sm text-zinc-200">{kondensasi(v.struktur)}</p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <Readout label="Rumus molekul" value={subskrip(rm)} />
              <Readout label="Mr" value={num(mr(jenis, n), 1)} />
              <Readout label="Isomer" value={String(vs.length)} />
            </div>
            <Status>{nm} ({subskrip(rm)}) adalah {jenis} {ket}; {vs.length > 1 ? `ada ${vs.length} isomer yang bisa dipilih untuk C${n}.` : "tidak ada isomer lain pada pilihan ini."}</Status>
          </div>

          <label className="mt-4 grid gap-1 text-sm font-bold">Jumlah karbon (n): {n}
            <input type="range" min={minC(jenis)} max={MAKS_C} step={1} value={n} onChange={(e) => { setN(+e.target.value); setVi(0); }} className={range} />
          </label>
          {vs.length > 1 && (
            <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label={jenis === "alkana" ? "Isomer" : "Posisi ikatan rangkap"}>
              {vs.map((x, i) => <button key={x.nama} type="button" aria-pressed={x === v} onClick={() => setVi(i)} className={`${simChip} !px-3 bg-zinc-800`}>{x.nama}</button>)}
            </div>
          )}
          <p className="mt-2 text-sm text-zinc-400">Rumus umum {RUMUS_UMUM[jenis].teks}, n = {n} → H = {RUMUS_UMUM[jenis].hitung(n)} → <strong className="text-current">{subskrip(`C${n}H${h}`)}</strong>{jenis === "alkana" && n >= 4 ? ". Isomer yang ditampilkan: rantai lurus dan bercabang metil (sebagian)." : ""}</p>
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Gugus fungsi">
            {GUGUS.map((x) => (
              <button key={x.id} type="button" aria-pressed={x.id === gid} onClick={() => setGid(x.id)} className={`${simChip} min-h-11 rounded-xl bg-zinc-800 py-1 text-left aria-pressed:ring-2 aria-pressed:ring-[var(--color-matcha-400)]`}>
                <span className="block text-sm">{x.nama}</span><span className="block text-xs font-normal opacity-80">{x.umum}</span>
              </button>
            ))}
          </div>
          <div className="sim-stage mt-3 p-3 sm:p-4">
            <p className="text-lg font-extrabold" style={{ color: G }}>{g.nama}</p>
            <p className="text-sm text-zinc-300">Gugus: {g.gugus}</p>
            <p className="mt-2 break-words text-center font-mono text-base text-zinc-100">{g.kondensasi}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-center">
              <Readout label="Contoh" value={g.contoh} />
              <Readout label="Rumus molekul" value={subskrip(g.rumus)} />
            </div>
            <Status>{g.contoh}{g.trivial ? ` (${g.trivial})` : ""} memiliki gugus {g.gugus.split(" (")[0]}; tata nama: {g.tata}.{g.isomer ? ` ${g.isomer}` : ""}</Status>
          </div>
          <p className="mt-2 text-sm text-zinc-400">Rumus umum: <strong className="text-current">{g.umum}</strong>, dengan R = gugus alkil (misalnya CH₃– dari metana).</p>
        </>
      )}
    </Frame>
  );
}
