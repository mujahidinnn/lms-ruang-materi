// Jangka sorong (nonius) dan mikrometer sekrup. Semua hitungan memakai bilangan bulat satuan skala terkecil (n).
export type AlatId = "j01" | "j005" | "mikro";
export type Alat = { id: AlatId; nama: string; res: number; maks: number; garis: number; panjangNonius: number };
export const ALAT: Alat[] = [
  { id: "j01", nama: "Jangka sorong 0,1 mm", res: 0.1, maks: 60, garis: 10, panjangNonius: 9 }, // 10 bagian nonius = 9 mm
  { id: "j005", nama: "Jangka sorong 0,05 mm", res: 0.05, maks: 60, garis: 20, panjangNonius: 19 }, // 20 bagian = 19 mm
  { id: "mikro", nama: "Mikrometer sekrup 0,01 mm", res: 0.01, maks: 25, garis: 50, panjangNonius: 0 }, // 50 bagian skala putar = 0,5 mm
];
export const alat = (id: AlatId) => ALAT.find((a) => a.id === id)!;

export type Benda = { id: string; nama: string; ukuran: number; ket: string; bentuk: "bola" | "kawat" | "koin" | "balok" };
export const BENDA: Benda[] = [
  { id: "kelereng", nama: "Kelereng", ukuran: 15.8, ket: "diameter", bentuk: "bola" },
  { id: "kawat", nama: "Kawat", ukuran: 1.37, ket: "diameter", bentuk: "kawat" },
  { id: "koin", nama: "Koin", ukuran: 22.15, ket: "diameter", bentuk: "koin" },
  { id: "balok", nama: "Balok", ukuran: 38.6, ket: "lebar", bentuk: "balok" },
];
export const muat = (a: Alat, mm: number) => mm <= a.maks;

const bulat = (x: number) => Math.round(x + 1e-9);
const r3 = (x: number) => Math.round(x * 1000) / 1000;
// Panjang mm -> jumlah skala terkecil (terdekat).
export const kuantisasi = (a: Alat, mm: number) => bulat(mm / a.res);
export const dariN = (a: Alat, n: number) => (r3(n * a.res));

export type Bacaan = { utama: number; skala: number; nilai: number };
// Jumlah skala terkecil n -> skala utama (mm) + garis skala nonius/putar yang berimpit.
export function bacaDariN(a: Alat, n: number): Bacaan {
  const perUtama = a.id === "mikro" ? 50 : bulat(1 / a.res); // skala per 1 mm (nonius) atau per 0,5 mm (putar)
  const langkah = a.id === "mikro" ? 0.5 : 1;
  const k = Math.floor(n / perUtama);
  return { utama: k * langkah, skala: n - k * perUtama, nilai: dariN(a, n) };
}
export const dariPosisi = (a: Alat, mm: number) => bacaDariN(a, kuantisasi(a, mm));
// Skala utama + garis nonius ke-k -> bacaan (mm).
export const bacaan = (a: Alat, utama: number, skala: number) => r3(utama + skala * a.res);
export const ketidakpastian = (a: Alat) => a.res / 2;

const desimal = (a: Alat) => (a.id === "j01" ? 1 : 2);
export const koma = (x: number, d: number) => x.toFixed(d).replace(".", ",");
export const tulis = (a: Alat, mm: number) => koma(mm, desimal(a));
export const tulisU = (a: Alat) => koma(ketidakpastian(a), desimal(a) + 1);
// Hitung angka penting dari teks bilangan ("23,40" -> 4; "0,05" -> 1).
export function angkaPenting(teks: string) {
  const d = teks.replace(/[−-]/, "").replace(/[.,]/, "").replace(/^0+/, "");
  return d.length;
}
export function parseAngka(teks: string): number | null {
  const t = teks.trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}
export const benar = (a: Alat, jawab: number, n: number) => Math.abs(jawab - dariN(a, n)) < a.res / 20;

// Pembangkit acak deterministik (mulberry32) untuk soal kuis.
export function acak(seed: number) {
  let t = (seed + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// Soal ke-seed: jumlah skala terkecil n; hindari bacaan bulat agar nonius perlu dibaca.
export function soal(a: Alat, seed: number) {
  const hi = bulat((a.id === "mikro" ? 20 : 45) / a.res), n = 1 + Math.floor(acak(seed) * (hi - 1));
  return n % (a.id === "mikro" ? 50 : bulat(1 / a.res)) === 0 ? n + 1 : n;
}

export function caraBaca(a: Alat, n: number): string[] {
  const b = bacaDariN(a, n), u = koma(b.utama, a.id === "mikro" ? 1 : 0);
  if (a.id === "mikro") {
    return [
      `Skala utama (selubung): garis terakhir yang terlihat di dekat tepi bidal = ${u} mm.`,
      `Skala putar: garis ke-${b.skala} berimpit dengan garis acuan, jadi ${b.skala} × 0,01 = ${koma(b.skala * 0.01, 2)} mm.`,
      `Hasil = ${u} + ${koma(b.skala * 0.01, 2)} = ${tulis(a, b.nilai)} mm.`,
    ];
  }
  return [
    `Skala utama: angka tepat sebelum garis nol nonius = ${u} mm.`,
    `Skala nonius: garis ke-${b.skala} berimpit dengan garis skala utama, jadi ${b.skala} × ${koma(a.res, desimal(a))} = ${koma(b.skala * a.res, desimal(a))} mm.`,
    `Hasil = ${u} + ${koma(b.skala * a.res, desimal(a))} = ${tulis(a, b.nilai)} mm.`,
  ];
}
