import { useState } from "react";
import Frame, { G, INK, simButton, simChip, simGhost } from "./Frame";
import { HOT, Readout, Status, range } from "./simKit";
import { ALAT, BENDA, alat as cariAlat, angkaPenting, bacaDariN, benar, caraBaca, dariN, kuantisasi, koma, muat, parseAngka, soal, tulis, tulisU } from "../../../lib/sim/jangka-sorong";
import type { Alat, AlatId, Benda } from "../../../lib/sim/jangka-sorong";

const MUTED = "#8a9171";

function Ikon({ b, x0, s, y }: { b: Benda; x0: number; s: number; y: number }) {
  const w = b.ukuran * s;
  if (b.bentuk === "balok") return <rect x={x0} y={y - 12} width={w} height="24" fill="#6b7a4a" stroke={G} strokeWidth="1.2" />;
  const r = w / 2;
  return <circle cx={x0 + r} cy={y} r={Math.max(r, 1.2)} fill={b.bentuk === "kawat" ? "#c8744a" : b.bentuk === "koin" ? "#c9b98a" : "#7dd3fc"} stroke={INK} strokeWidth="1" opacity="0.95" />;
}

// Gambar keseluruhan alat dengan benda di antara rahang.
function Ikhtisar({ a, benda, n }: { a: Alat; benda: Benda | null; n: number }) {
  const mikro = a.id === "mikro", s = mikro ? 9.5 : 4.3, x0 = 20, buka = n * a.res, xr = x0 + buka * s;
  const sempit = benda ? kuantisasi(a, benda.ukuran) > n : false;
  return (
    <svg viewBox="0 0 320 78" role="img" aria-label={`${a.nama} terbuka ${tulis(a, buka)} milimeter`} className="h-auto w-full">
      {mikro ? (
        <g>
          <path d={`M${x0 - 8} 24V12H${x0 + 230}`} fill="none" stroke="#8a9171" strokeWidth="6" strokeLinecap="round" />
          <rect x={x0 - 8} y="22" width="8" height="30" fill="#bfc0b5" />
          <rect x={xr} y="30" width={Math.max(10, 240 - xr)} height="14" fill="#a5a79b" />
          <rect x={xr + 40} y="24" width="26" height="26" rx="3" fill="#5c5e54" />
        </g>
      ) : (
        <g>
          <rect x={x0 - 14} y="40" width="300" height="14" fill="#3c3e36" stroke="#5c5e54" />
          {Array.from({ length: 62 }, (_, i) => <path key={i} d={`M${x0 + i * s * 1} 40v${i % 10 === 0 ? 8 : i % 5 === 0 ? 6 : 4}`} stroke={MUTED} strokeWidth="0.8" />)}
          <rect x={x0 - 6} y="8" width="6" height="42" fill="#bfc0b5" />
          <rect x={xr} y="8" width="6" height="42" fill={sempit ? HOT : "#bfc0b5"} />
          <rect x={xr} y="36" width="62" height="22" rx="3" fill="#5c5e54" opacity="0.92" />
        </g>
      )}
      {benda && <Ikon b={benda} x0={x0} s={s} y={mikro ? 37 : 30} />}
      <text x="316" y="74" fontSize="9" textAnchor="end" fill={MUTED}>bukaan {tulis(a, buka)} mm</text>
    </svg>
  );
}

// Tampilan diperbesar skala utama + skala nonius.
function Nonius({ a, n, tunjuk }: { a: Alat; n: number; tunjuk: boolean }) {
  const b = bacaDariN(a, n), buka = n * a.res, W = a.panjangNonius + 3, z = 288 / W, m0 = Math.floor(buka) - 1, X = (mm: number) => 16 + (mm - m0) * z;
  const pitch = (a.panjangNonius / a.garis) * z;
  const ticks = Array.from({ length: W + 1 }, (_, i) => m0 + i).filter((m) => m >= 0);
  return (
    <svg viewBox="0 0 320 108" role="img" aria-label={`Skala utama dan skala nonius ${a.nama}`} className="h-auto w-full">
      <rect x="4" y="14" width="312" height="34" fill="#d3d4ca" /><rect x="4" y="48" width="312" height="44" fill="#bfc0b5" />
      {ticks.map((m) => {
        const hit = tunjuk && m === Math.floor(b.utama), mark = tunjuk && m === Math.floor(b.utama) + b.skala && b.skala > 0;
        return (
          <g key={m}>
            <path d={`M${X(m)} 48v-${m % 5 === 0 ? 20 : 13}`} stroke={hit ? "#2f6b1d" : INK} strokeWidth={hit ? 2.6 : 1.1} />
            {(z >= 20 || m % 5 === 0) && <text x={X(m)} y="23" fontSize="9" textAnchor="middle" fill={hit ? "#2f6b1d" : INK} fontWeight={hit ? 800 : 400}>{m}</text>}
            {mark && <path d={`M${X(m)} 14V92`} stroke={HOT} strokeWidth="1.6" />}
          </g>
        );
      })}
      {Array.from({ length: a.garis + 1 }, (_, i) => {
        const x = X(buka) + i * pitch, hit = tunjuk && i === b.skala, sepuluh = a.garis / 10, label = i % sepuluh === 0;
        return (
          <g key={i}>
            <path d={`M${x} 48v${label ? 20 : 13}`} stroke={hit ? HOT : INK} strokeWidth={hit ? 2.4 : 1.1} />
            {label && <text x={x} y="82" fontSize="9" textAnchor="middle" fill={INK}>{i / sepuluh}</text>}
          </g>
        );
      })}
      <path d={`M${X(buka)} 40V96`} stroke="#2f6b1d" strokeWidth="1.4" strokeDasharray="3 2" opacity={tunjuk ? 1 : 0} />
      <text x="8" y="104" fontSize="8" fill={MUTED}>atas: skala utama (mm) · bawah: skala nonius</text>
    </svg>
  );
}

function Mikro({ n, tunjuk }: { n: number; tunjuk: boolean }) {
  const a = ALAT[2], b = bacaDariN(a, n), buka = n * a.res, Xe = 150, s = 46, Y = 62;
  const ms = Array.from({ length: 12 }, (_, i) => b.utama - i * 0.5).filter((m) => m >= 0 && Xe - (buka - m) * s > 6);
  return (
    <svg viewBox="0 0 320 124" role="img" aria-label="Selubung dan bidal mikrometer sekrup" className="h-auto w-full">
      <rect x="4" y="44" width={Xe - 4} height="36" fill="#d3d4ca" />
      <rect x={Xe} y="6" width="160" height="112" fill="#bfc0b5" stroke="#5c5e54" />
      <path d={`M4 ${Y}H${Xe}`} stroke={INK} strokeWidth="1.2" />
      {ms.map((m) => {
        const x = Xe - (buka - m) * s, utuh = Number.isInteger(m), hit = tunjuk && m === b.utama;
        return (
          <g key={m}>
            <path d={utuh ? `M${x} ${Y}v-14` : `M${x} ${Y}v14`} stroke={hit ? "#2f6b1d" : INK} strokeWidth={hit ? 2.8 : 1.3} />
            {utuh && <text x={x} y="40" fontSize="9" textAnchor="middle" fill={INK}>{m}</text>}
          </g>
        );
      })}
      {Array.from({ length: 17 }, (_, i) => i - 8).map((d) => {
        const j = (((b.skala + d) % 50) + 50) % 50, y = Y + d * 6.2, lima = j % 5 === 0, hit = tunjuk && d === 0;
        return (
          <g key={d}>
            <path d={`M${Xe} ${y}h${lima ? 24 : 14}`} stroke={hit ? HOT : INK} strokeWidth={hit ? 2.6 : 1} />
            {lima && <text x={Xe + 32} y={y + 3} fontSize="9" fill={hit ? HOT : INK} fontWeight={hit ? 800 : 400}>{j}</text>}
          </g>
        );
      })}
      <path d={`M4 ${Y}H${Xe + 160}`} stroke={tunjuk ? HOT : "#5c5e54"} strokeWidth="1.2" strokeDasharray={tunjuk ? undefined : "3 3"} />
      <text x="8" y="116" fontSize="8" fill={MUTED}>kiri: selubung (mm) · kanan: skala putar pada garis acuan</text>
    </svg>
  );
}

const input = "min-h-11 w-full rounded-xl border-2 border-noir bg-zinc-800 px-3 text-base font-bold";

export default function JangkaSorong({ title }: { title: string }) {
  const [aid, setAid] = useState<AlatId>("j01");
  const [mode, setMode] = useState<"ukur" | "kuis">("ukur");
  const [bid, setBid] = useState("kelereng");
  const [n, setN] = useState(110);
  const [tunjuk, setTunjuk] = useState(false);
  const [seed, setSeed] = useState(1);
  const [jawab, setJawab] = useState("");
  const [hasil, setHasil] = useState<null | { ok: boolean; teks: string }>(null);
  const [skor, setSkor] = useState({ ok: 0, total: 0 });
  const a = cariAlat(aid), benda = BENDA.find((x) => x.id === bid)!;
  const target = kuantisasi(a, benda.ukuran), maxN = Math.floor(a.maks / a.res), besar = a.id === "mikro" ? 50 : Math.round(1 / a.res);
  const nq = soal(a, seed), nTampil = mode === "kuis" ? nq : n;
  const pas = n === target;
  const geser = (d: number) => { setN(Math.min(maxN, Math.max(0, n + d))); setTunjuk(false); };
  const pilihAlat = (id: AlatId) => {
    const na = cariAlat(id), ada = muat(na, benda.ukuran) ? benda : BENDA.find((x) => muat(na, x.ukuran))!;
    setAid(id); setBid(ada.id); setN(Math.round(kuantisasi(na, ada.ukuran) * 0.7)); setTunjuk(false); setHasil(null); setJawab(""); setSeed((q) => q + 1);
  };
  const periksa = () => {
    const v = parseAngka(jawab);
    if (v === null) { setHasil({ ok: false, teks: "Tulis angka saja, misalnya 23,4." }); return; }
    const ok = benar(a, v, nq), nilai = dariN(a, nq);
    setSkor((q) => ({ ok: q.ok + (ok ? 1 : 0), total: q.total + 1 }));
    setTunjuk(true);
    setHasil({ ok, teks: ok ? `Benar: ${tulis(a, nilai)} mm, ${angkaPenting(tulis(a, nilai))} angka penting.` : `Belum tepat: jawabanmu ${koma(v, 2)} mm, bacaan yang benar ${tulis(a, nilai)} mm. Cari garis ${a.id === "mikro" ? "skala putar di garis acuan" : "nonius yang berimpit"}.` });
  };
  const lagi = () => { setSeed(seed + 1); setJawab(""); setHasil(null); setTunjuk(false); };
  const b = bacaDariN(a, nTampil);
  const langkah = caraBaca(a, nTampil);
  const u = koma(b.utama, a.id === "mikro" ? 1 : 0);
  const nilai = tulis(a, b.nilai), U = tulisU(a), res = koma(a.res, a.id === "j01" ? 1 : 2);
  const buka = mode === "ukur" ? pas : !!hasil || tunjuk;

  return (
    <Frame title={title} hint="Geser rahang sampai menjepit benda, lalu baca skala utama dan skala nonius; coba juga kuis baca angka.">
      <div className="mb-2 grid gap-1 sm:grid-cols-3" role="group" aria-label="Alat ukur">
        {ALAT.map((x) => <button key={x.id} type="button" aria-pressed={aid === x.id} onClick={() => pilihAlat(x.id)} className={`${simChip} bg-zinc-800`}>{x.nama}</button>)}
      </div>
      <div className="mb-3 flex gap-1 rounded-full bg-zinc-800 p-1" role="group" aria-label="Mode">
        {([["ukur", "Ukur benda"], ["kuis", "Kuis baca angka"]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={mode === k} onClick={() => { setMode(k); setTunjuk(false); setHasil(null); }} className={`${simChip} flex-1`}>{l}</button>)}
      </div>

      <div className="sim-stage p-3 sm:p-4">
        {mode === "ukur" && <Ikhtisar a={a} benda={benda} n={n} />}
        {a.id === "mikro" ? <Mikro n={nTampil} tunjuk={tunjuk} /> : <Nonius a={a} n={nTampil} tunjuk={tunjuk} />}
        {mode === "ukur" ? (
          <>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center">
              <Readout label="Bacaan" value={pas ? `${nilai} mm` : "—"} />
              <Readout label="Ketidakpastian" value={`± ${U} mm`} />
              <Readout label="Angka penting" value={pas ? String(angkaPenting(nilai)) : "—"} />
            </div>
            <Status hot={!pas}>{pas ? `Rahang pas menjepit ${benda.nama.toLowerCase()}: ${benda.ket} = (${nilai} ± ${U}) mm.` : n < target ? `Rahang belum cukup terbuka, ${benda.nama.toLowerCase()} tidak muat: buka lebih lebar.` : `Rahang terlalu lebar (${tulis(a, n * a.res)} mm): geser sampai tepat menyentuh ${benda.nama.toLowerCase()}.`}</Status>
          </>
        ) : (
          <>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center">
              <Readout label="Soal" value={`#${seed}`} />
              <Readout label="Benar" value={`${skor.ok}/${skor.total}`} />
              <Readout label="Ketidakpastian" value={`± ${U} mm`} />
            </div>
            <Status hot={hasil ? !hasil.ok : false}>{hasil ? hasil.teks : "Baca skala di atas, lalu tulis bacaan dalam mm dan tekan Periksa."}</Status>
          </>
        )}
        {tunjuk && (
          <ol className="mt-3 space-y-1 text-sm text-zinc-300">{langkah.map((t, i) => <li key={i}>{i + 1}. {t}</li>)}</ol>
        )}
      </div>

      {mode === "ukur" ? (
        <>
          <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="Benda">
            {BENDA.map((x) => <button key={x.id} type="button" disabled={!muat(a, x.ukuran)} aria-pressed={bid === x.id} onClick={() => { setBid(x.id); setN(Math.round(kuantisasi(a, x.ukuran) * 0.7)); setTunjuk(false); }} className={`${simChip} !px-3 bg-zinc-800 disabled:opacity-40`}>{x.nama}</button>)}
          </div>
          <label className="mt-3 grid gap-1 text-sm font-bold">Bukaan rahang: {tulis(a, n * a.res)} mm
            <input type="range" min={0} max={maxN} step={1} value={n} onChange={(e) => geser(+e.target.value - n)} className={range} />
          </label>
          <div className="mt-2 grid grid-cols-4 gap-2">
            <button type="button" onClick={() => geser(-besar)} className={simGhost}>−{koma(besar * a.res, a.id === "mikro" ? 1 : 0)}</button>
            <button type="button" onClick={() => geser(-1)} className={simGhost}>−{koma(a.res, a.id === "j01" ? 1 : 2)}</button>
            <button type="button" onClick={() => geser(1)} className={simGhost}>+{koma(a.res, a.id === "j01" ? 1 : 2)}</button>
            <button type="button" onClick={() => geser(besar)} className={simGhost}>+{koma(besar * a.res, a.id === "mikro" ? 1 : 0)}</button>
          </div>
          <div className="mt-3"><button type="button" disabled={!pas} onClick={() => setTunjuk(!tunjuk)} className={simButton}>{tunjuk ? "Sembunyikan cara baca" : "Tunjukkan cara baca"}</button></div>
        </>
      ) : (
        <div className="mt-3 grid gap-2">
          <label className="grid gap-1 text-sm font-bold">Bacaanmu (mm)
            <input inputMode="decimal" value={jawab} onChange={(e) => setJawab(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !hasil && periksa()} placeholder="mis. 23,4" className={input} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!!hasil} onClick={periksa} className={simButton}>Periksa</button>
            <button type="button" onClick={() => setTunjuk(!tunjuk)} className={simGhost}>{tunjuk ? "Sembunyikan cara baca" : "Tunjukkan cara baca"}</button>
            <button type="button" onClick={lagi} className={simGhost}>Soal berikutnya</button>
          </div>
        </div>
      )}
      <p className="mt-2 text-sm text-zinc-400">
        {buka ? <>x = skala utama + (garis berimpit × ketelitian) = {u} + ({b.skala} × {res}) = <strong className="text-current">{nilai} mm</strong>; Δx = ½ × {res} = {U} mm</> : <>x = skala utama + (garis berimpit × ketelitian); Δx = ½ × {res} = {U} mm</>}
      </p>
    </Frame>
  );
}
