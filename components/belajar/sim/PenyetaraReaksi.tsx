import { Fragment, useMemo, useState } from "react";
import Frame, { G, simButton, simGhost } from "./Frame";
import { Feedback, HOT, INKTEXT, MUTED } from "./Parts";
import { SOAL, massaSisi, neraca, selesaikan, setara, subskrip, umpanBalik, type Soal } from "../../../lib/sim/reaksi";
import { num } from "../../../lib/sim/num-id";

const MAKS = 12;
const awal = (s: Soal) => Array<number>(s.kiri.length + s.kanan.length).fill(1);

export default function PenyetaraReaksi({ title }: { title: string }) {
  const [idx, setIdx] = useState(0);
  const [koef, setKoef] = useState<number[]>(() => awal(SOAL[0]));
  const [tantangan, setTantangan] = useState(false);
  const [selesai, setSelesai] = useState<string[]>([]);
  const s = SOAL[idx];
  const kk = koef.slice(0, s.kiri.length), kn = koef.slice(s.kiri.length);
  const ok = setara(s.kiri, s.kanan, kk, kn);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- dependensi turunan sudah tercakup
  const kunci = useMemo(() => selesaikan(s.kiri, s.kanan) ?? [], [idx]);
  const a = neraca(s.kiri, kk), b = neraca(s.kanan, kn);
  const unsur = [...new Set([...Object.keys(neraca(s.kiri, awal(s)), ), ...Object.keys(neraca(s.kanan, awal(s)))])];
  const maks = Math.max(1, ...unsur.map((e) => Math.max(a[e] ?? 0, b[e] ?? 0)));
  const fb = umpanBalik(s, kk, kn);

  const ganti = (i: number) => { setIdx(i); setKoef(awal(SOAL[i])); };
  const ubah = (i: number, d: number) => {
    const next = koef.map((v, j) => (j === i ? Math.max(1, Math.min(MAKS, v + d)) : v));
    setKoef(next);
    if (tantangan && setara(s.kiri, s.kanan, next.slice(0, s.kiri.length), next.slice(s.kiri.length)) && !selesai.includes(s.id)) setSelesai([...selesai, s.id]);
  };
  const petunjuk = () => {
    const i = koef.findIndex((v, j) => v !== kunci[j]);
    if (i >= 0) setKoef(koef.map((v, j) => (j === i ? kunci[j] : v)));
  };
  const berikut = () => ganti(tantangan ? SOAL.findIndex((x, i) => i !== idx && !selesai.includes(x.id)) : (idx + 1) % SOAL.length);

  const suku = (rumus: string, i: number) => (
    <div key={`${rumus}${i}`} className="flex flex-col items-center gap-1">
      <button type="button" className="inline-flex size-11 items-center justify-center rounded-full bg-zinc-800 text-xl font-bold disabled:opacity-40" disabled={koef[i] >= MAKS} onClick={() => ubah(i, 1)} aria-label={`Tambah koefisien ${rumus}`}>+</button>
      <span className="text-2xl font-extrabold" style={{ color: G }} aria-label={`koefisien ${koef[i]}`}>{koef[i]}</span>
      <button type="button" className="inline-flex size-11 items-center justify-center rounded-full bg-zinc-800 text-xl font-bold disabled:opacity-40" disabled={koef[i] <= 1} onClick={() => ubah(i, -1)} aria-label={`Kurangi koefisien ${rumus}`}>−</button>
      <span className="text-lg font-extrabold" style={{ color: INKTEXT }}>{subskrip(rumus)}</span>
    </div>
  );
  const sisi = (daftar: string[], dari: number) => daftar.map((r, j) => <Fragment key={j}>{j > 0 && <span className="self-center text-xl font-bold" style={{ color: MUTED }}>+</span>}{suku(r, dari + j)}</Fragment>);
  const sisaSoal = SOAL.filter((x) => !selesai.includes(x.id)).length;

  return (
    <Frame title={title} hint="Atur koefisien tiap zat dengan + dan −; reaksi setara bila batang atom kiri dan kanan sama panjang dan berwarna hijau.">
      <div className="sim-stage p-3 sm:p-4">
        <p className="text-xs font-bold" style={{ color: MUTED }}>{s.nama}{tantangan ? ` · tantangan ${selesai.length}/${SOAL.length} selesai` : ""}</p>
        <div className="mt-2 flex flex-wrap items-start justify-center gap-x-2 gap-y-3">
          {sisi(s.kiri, 0)}
          <span className="self-center px-1 text-2xl font-bold" style={{ color: G }} aria-label="menghasilkan">→</span>
          {sisi(s.kanan, s.kiri.length)}
        </div>

        <div className="mt-4 grid gap-2" role="table" aria-label="Neraca atom">
          <div className="grid grid-cols-[2.5rem_1fr_1fr] gap-2 text-[11px] text-[#a3ab8f]" role="row"><span /><span className="text-right">Kiri</span><span>Kanan</span></div>
          {unsur.map((e) => {
            const sama = (a[e] ?? 0) === (b[e] ?? 0), warna = sama ? G : HOT;
            return (
              <div key={e} className="grid grid-cols-[2.5rem_1fr_1fr] items-center gap-2" role="row">
                <span className="text-base font-extrabold" style={{ color: warna }}>{e}</span>
                <div className="flex items-center justify-end gap-1"><span className="text-sm font-bold">{a[e] ?? 0}</span><div className="h-3 rounded-l-full" style={{ width: `${((a[e] ?? 0) / maks) * 100}%`, maxWidth: "calc(100% - 1.5rem)", background: warna }} /></div>
                <div className="flex items-center gap-1"><div className="h-3 rounded-r-full" style={{ width: `${((b[e] ?? 0) / maks) * 100}%`, maxWidth: "calc(100% - 1.5rem)", background: warna }} /><span className="text-sm font-bold">{b[e] ?? 0}</span></div>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-xs" style={{ color: MUTED }}>Massa kiri {num(massaSisi(s.kiri, kk), 2)} · kanan {num(massaSisi(s.kanan, kn), 2)} (satuan Ar){ok ? ": sama, massa kekal." : "."}</p>
        <Feedback tone={fb.nada}>{fb.teks}</Feedback>
      </div>

      <div className="mt-4 grid gap-3">
        <label className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1 text-sm font-bold">Reaksi
          <select value={idx} disabled={tantangan} onChange={(e) => ganti(+e.target.value)} className="min-h-11 w-full min-w-0 rounded-xl border-2 border-zinc-700 bg-zinc-900 px-3 text-base disabled:opacity-60">
            {SOAL.map((x, i) => <option key={x.id} value={i}>{x.nama}: {subskrip(x.kiri.join(" + "))} → {subskrip(x.kanan.join(" + "))}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={simButton} disabled={tantangan || ok} onClick={petunjuk}>Petunjuk</button>
          <button type="button" className={simGhost} onClick={() => setKoef(awal(s))}>Ulangi</button>
          <button type="button" className={simGhost} aria-pressed={tantangan} onClick={() => { setTantangan(!tantangan); setSelesai([]); setKoef(awal(s)); }}>{tantangan ? "Keluar tantangan" : "Mode tantangan"}</button>
          {tantangan && ok && sisaSoal > 0 && <button type="button" className={simButton} onClick={berikut}>Soal berikutnya</button>}
        </div>
        {tantangan && <p className="text-sm text-zinc-400">{sisaSoal === 0 ? "Semua reaksi sudah kamu setarakan." : "Tanpa petunjuk: setarakan, lalu lanjut ke soal berikutnya."}</p>}
      </div>
    </Frame>
  );
}
