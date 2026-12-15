import { useMemo, useState } from "react";
import Frame, { G, simChip } from "./Frame";
import { Feedback, MUTED } from "./Parts";
import { KATEGORI, UNSUR, WUJUD_LABEL, unsurZ, type Kategori, type Wujud } from "../../../lib/sim/kimia-data";
import { WARNA, cocok, elektronValensi, hitung, kegunaan, konfigurasiTeks, labelKategori, ringkas, selDari } from "../../../lib/sim/tabel-periodik";
import { num } from "../../../lib/sim/num-id";

const WUJUD: Wujud[] = ["padat", "cair", "gas", "belum-pasti"];
const CELL = "h-11 w-10";

export default function TabelPeriodik({ title }: { title: string }) {
  const [pilih, setPilih] = useState(26);
  const [kategori, setKategori] = useState<Kategori | null>(null);
  const [wujud, setWujud] = useState<Wujud | null>(null);
  const [q, setQ] = useState("");
  const f = { kategori, wujud, q };
  const u = unsurZ(pilih);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- dependensi turunan sudah tercakup
  const jumlah = useMemo(() => hitung(f), [kategori, wujud, q]);
  const aktif = kategori || wujud || q.trim();

  const tombol = (z: number) => {
    const x = unsurZ(z), s = selDari(x), ok = cocok(x, f);
    return (
      <button key={z} type="button" onClick={() => setPilih(z)} aria-pressed={z === pilih} aria-label={`${x.nama}, nomor atom ${z}`}
        style={{ gridRow: s.baris, gridColumn: s.kolom, background: WARNA[x.kategori], opacity: ok ? 1 : 0.18, outline: z === pilih ? "3px solid #fff" : undefined, outlineOffset: -2 }}
        className={`${CELL} flex flex-col items-center justify-center rounded-md leading-none text-[#12140d]`}>
        <span className="text-[8px] font-bold">{z}</span>
        <span className="text-[13px] font-extrabold">{x.simbol}</span>
      </button>
    );
  };
  const rangka = (baris: number, teks: string, kolom = 3) => (
    <div key={teks} style={{ gridRow: baris, gridColumn: kolom }} className={`${CELL} flex items-center justify-center rounded-md border border-dashed text-[9px] font-bold`}>{teks}</div>
  );

  return (
    <Frame title={title} hint="Ketuk unsur untuk melihat kartu detailnya, lalu saring berdasarkan kategori, wujud, atau ketik lambang atau nama.">
      <div className="sim-stage p-3 sm:p-4">
        <label className="grid gap-1 text-sm font-bold">Cari lambang atau nama
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="mis. Na, besi, 79" className="min-h-11 w-full rounded-xl border-2 border-zinc-700 bg-zinc-900 px-3 text-base" />
        </label>

        <p className="mt-3 text-xs" style={{ color: MUTED }}>Geser tabel ke samping bila layar sempit.</p>
        <div className="mt-1 overflow-x-auto pb-2" tabIndex={0} aria-label="Tabel periodik, dapat digulir">
          <div className="grid w-max gap-0.5" style={{ gridTemplateColumns: "repeat(18, 2.5rem)", gridTemplateRows: "repeat(10, 2.75rem)" }}>
            {UNSUR.map((x) => tombol(x.z))}
            {rangka(6, "57–71")}
            {rangka(7, "89–103")}
            <div style={{ gridRow: 8 }} aria-hidden />
          </div>
        </div>

        <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Filter kategori">
          {KATEGORI.map((k) => (
            <button key={k.id} type="button" aria-pressed={kategori === k.id} onClick={() => setKategori(kategori === k.id ? null : k.id)}
              className={`${simChip} flex items-center gap-2 border border-zinc-700`}>
              <span className="size-3 rounded-sm" style={{ background: WARNA[k.id] }} />{k.label}
            </button>
          ))}
        </div>
        <div className="mt-1 flex flex-wrap gap-1" role="group" aria-label="Filter wujud pada 25 derajat Celsius">
          {WUJUD.map((w) => (
            <button key={w} type="button" aria-pressed={wujud === w} onClick={() => setWujud(wujud === w ? null : w)} className={`${simChip} border border-zinc-700`}>{WUJUD_LABEL[w]}</button>
          ))}
          {aktif ? <button type="button" onClick={() => { setKategori(null); setWujud(null); setQ(""); }} className={`${simChip} text-[#ff6b4a]`}>Reset</button> : null}
        </div>

        <div className="mt-3 rounded-xl bg-[#1d2213] p-3">
          <div className="flex items-center gap-3">
            <div className="flex size-16 shrink-0 flex-col items-center justify-center rounded-lg text-[#12140d]" style={{ background: WARNA[u.kategori] }}>
              <span className="text-[10px] font-bold">{u.z}</span>
              <span className="text-2xl font-extrabold leading-none">{u.simbol}</span>
            </div>
            <div className="min-w-0">
              <p className="text-lg font-extrabold" style={{ color: G }}>{u.nama}</p>
              <p className="text-xs text-[#a3ab8f]">{labelKategori(u.kategori)} · {WUJUD_LABEL[u.wujud]}</p>
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
            <Item k="Massa atom (Ar)" v={num(u.ar, u.ar % 1 === 0 ? 0 : 3)} />
            <Item k="Golongan" v={u.golongan === null ? "— (deret f)" : String(u.golongan)} />
            <Item k="Periode" v={String(u.periode)} />
            <Item k="Blok" v={u.blok} />
            <Item k="Elektron valensi" v={String(elektronValensi(u.z))} />
            <Item k="Elektronegativitas" v={u.en === null ? "—" : num(u.en, 2)} />
            <div className="col-span-2"><Item k="Konfigurasi elektron" v={konfigurasiTeks(u.z)} /></div>
            <div className="col-span-2"><Item k="Kegunaan" v={kegunaan(u)} /></div>
          </dl>
        </div>
        <Feedback tone={aktif && jumlah === 0 ? "hot" : "info"}>
          {aktif ? `${jumlah} unsur cocok dengan saringanmu.` : ringkas(u)}
        </Feedback>
      </div>
    </Frame>
  );
}

function Item({ k, v }: { k: string; v: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-[#a3ab8f]">{k}</dt>
      <dd className="break-words font-bold">{v}</dd>
    </div>
  );
}
