import { arDari, unsurSimbol } from "./kimia-data";

export type Hitungan = Record<string, number>;
export type Resep = {
  id: string; rumus: string; nama: string; atom: Hitungan;
  posisi: { s: string; x: number; y: number }[]; // koordinat di sel 90x90 berpusat di (0,0)
  ikatan: [number, number, 1 | 2 | 3][]; // pasangan indeks atom + orde; kosong untuk senyawa ionik
  bentuk: string; polar: boolean | null; // null = senyawa ionik
};

export const VALENSI: Record<string, number> = { H: 1, C: 4, N: 3, O: 2, Cl: 1, Na: 1 };
export const ATOM_PILIHAN = ["H", "C", "N", "O", "Cl", "Na"];
export const MAKS_ATOM = 16;

const A = (s: string, x: number, y: number) => ({ s, x, y });
export const RESEP: Resep[] = [
  { id: "ch4", rumus: "CH4", nama: "Metana", atom: { C: 1, H: 4 }, posisi: [A("C", 0, 0), A("H", -26, -22), A("H", 26, -22), A("H", -26, 22), A("H", 26, 22)], ikatan: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], bentuk: "Tetrahedral (109,5°)", polar: false },
  { id: "nh3", rumus: "NH3", nama: "Amonia", atom: { N: 1, H: 3 }, posisi: [A("N", 0, -14), A("H", -28, 12), A("H", 0, 24), A("H", 28, 12)], ikatan: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], bentuk: "Piramida segitiga (107°)", polar: true },
  { id: "h2o", rumus: "H2O", nama: "Air", atom: { H: 2, O: 1 }, posisi: [A("O", 0, -12), A("H", -27, 9), A("H", 27, 9)], ikatan: [[0, 1, 1], [0, 2, 1]], bentuk: "Bengkok (104,5°)", polar: true },
  { id: "co2", rumus: "CO2", nama: "Karbon dioksida", atom: { C: 1, O: 2 }, posisi: [A("C", 0, 0), A("O", -30, 0), A("O", 30, 0)], ikatan: [[0, 1, 2], [0, 2, 2]], bentuk: "Linear (180°)", polar: false },
  { id: "hcl", rumus: "HCl", nama: "Hidrogen klorida", atom: { H: 1, Cl: 1 }, posisi: [A("H", -20, 0), A("Cl", 16, 0)], ikatan: [[0, 1, 1]], bentuk: "Linear (diatomik)", polar: true },
  { id: "nacl", rumus: "NaCl", nama: "Natrium klorida", atom: { Na: 1, Cl: 1 }, posisi: [A("Na", -17, 0), A("Cl", 17, 0)], ikatan: [], bentuk: "Pasangan ion (kisi kristal kubik)", polar: null },
  { id: "o2", rumus: "O2", nama: "Oksigen", atom: { O: 2 }, posisi: [A("O", -17, 0), A("O", 17, 0)], ikatan: [[0, 1, 2]], bentuk: "Linear (diatomik)", polar: false },
  { id: "n2", rumus: "N2", nama: "Nitrogen", atom: { N: 2 }, posisi: [A("N", -17, 0), A("N", 17, 0)], ikatan: [[0, 1, 3]], bentuk: "Linear (diatomik)", polar: false },
  { id: "h2", rumus: "H2", nama: "Hidrogen", atom: { H: 2 }, posisi: [A("H", -16, 0), A("H", 16, 0)], ikatan: [[0, 1, 1]], bentuk: "Linear (diatomik)", polar: false },
  { id: "cl2", rumus: "Cl2", nama: "Klorin", atom: { Cl: 2 }, posisi: [A("Cl", -19, 0), A("Cl", 19, 0)], ikatan: [[0, 1, 1]], bentuk: "Linear (diatomik)", polar: false },
];
const JUMLAH = (r: Resep) => Object.values(r.atom).reduce((a, b) => a + b, 0);
const URUT = [...RESEP].sort((a, b) => JUMLAH(b) - JUMLAH(a)); // stabil: prioritas senyawa besar dulu

export const jumlahAtom = (h: Hitungan) => Object.values(h).reduce((a, b) => a + b, 0);

// Massa molekul relatif dari Ar.
export const mr = (h: Hitungan) => Object.entries(h).reduce((s, [k, n]) => s + arDari(k) * n, 0);

export function jenisIkatan(a: string, b: string) {
  const d = Math.abs(unsurSimbol(a)!.en! - unsurSimbol(b)!.en!);
  return { selisih: d, jenis: d >= 1.7 ? "Ionik" : d >= 0.4 ? "Kovalen polar" : "Kovalen nonpolar" };
}

export function jenisMolekul(r: Resep): string {
  const pasang = r.ikatan.length ? r.ikatan.map(([i, j]) => [r.posisi[i].s, r.posisi[j].s]) : [Object.keys(r.atom)];
  const d = pasang.map(([a, b]) => jenisIkatan(a, b)).sort((x, y) => y.selisih - x.selisih)[0];
  const orde = Math.max(0, ...r.ikatan.map((b) => b[2]));
  return d.jenis + (orde === 2 ? " (rangkap dua)" : orde === 3 ? " (rangkap tiga)" : "");
}

// Hasil rakit dari atom di panggung: molekul yang terbentuk + atom bebas.
// ponytail: serakah (senyawa besar dulu); tak selalu optimal untuk campuran ambigu seperti 2 H + 2 O.
export function rakit(atom: Hitungan): { molekul: Resep[]; bebas: Hitungan } {
  const sisa = { ...atom }, molekul: Resep[] = [];
  for (const r of URUT) {
    while (Object.entries(r.atom).every(([k, n]) => (sisa[k] ?? 0) >= n)) {
      for (const [k, n] of Object.entries(r.atom)) sisa[k] -= n;
      molekul.push(r);
    }
  }
  return { molekul, bebas: Object.fromEntries(Object.entries(sisa).filter(([, n]) => n > 0)) };
}

// Atom tambahan yang dibutuhkan agar atom bebas bisa menjadi satu molekul resep.
export function saran(bebas: Hitungan): { resep: Resep; tambah: Hitungan } | null {
  let terbaik: { resep: Resep; tambah: Hitungan } | null = null, minim = Infinity;
  for (const r of RESEP) {
    if (!Object.entries(bebas).every(([k, n]) => (r.atom[k] ?? 0) >= n)) continue;
    const tambah = Object.fromEntries(Object.entries(r.atom).map(([k, n]) => [k, n - (bebas[k] ?? 0)]).filter(([, n]) => (n as number) > 0));
    const t = jumlahAtom(tambah as Hitungan);
    if (t > 0 && t < minim) { minim = t; terbaik = { resep: r, tambah: tambah as Hitungan }; }
  }
  return terbaik;
}

const SUB = "₀₁₂₃₄₅₆₇₈₉";
export const subskrip = (s: string) => s.replace(/\d/g, (d) => SUB[+d]);
export const teksHitungan = (h: Hitungan) => Object.entries(h).map(([k, n]) => `${n} ${k}`).join(" + ");

export function umpanBalik(atom: Hitungan): { nada: "info" | "good" | "hot"; teks: string } {
  const { molekul, bebas } = rakit(atom);
  if (!jumlahAtom(atom)) return { nada: "info", teks: "Ketuk atom di bawah untuk menaruhnya di panggung; atom yang valensinya terpenuhi langsung berikatan." };
  const s = saran(bebas);
  if (!Object.keys(bebas).length) {
    const nama = [...new Set(molekul.map((m) => m.nama.toLowerCase()))].join(" dan ");
    return { nada: "good", teks: `Semua atom berikatan: terbentuk ${nama}.` };
  }
  if (s) return { nada: "info", teks: `Tambah ${teksHitungan(s.tambah)} untuk membentuk ${s.resep.nama.toLowerCase()} (${subskrip(s.resep.rumus)}).` };
  return { nada: "hot", teks: `Atom ${Object.keys(bebas).join(", ")} belum menemukan pasangan yang valensinya cocok; coba kurangi atau ganti atom.` };
}
