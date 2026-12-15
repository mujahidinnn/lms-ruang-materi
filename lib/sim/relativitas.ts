// Relativitas khusus. beta = v/c.
export const C = 299792458; // m/s
const root = (b: number) => Math.sqrt(1 - b * b);
export const gamma = (b: number) => 1 / root(b);
/** γ − 1 tanpa pembatalan angka untuk β sangat kecil. */
export const gammaMin1 = (b: number) => (b * b) / (root(b) * (1 + root(b)));
/** Bagian waktu bumi yang "hilang" di jam bergerak: 1 − 1/γ. */
export const tertinggal = (b: number) => (b * b) / (1 + root(b));
/** Selang jam bergerak untuk selang t jam bumi. */
export const waktuBergerak = (t: number, b: number) => t * root(b);
/** Panjang teramati L = L0/γ. */
export const kontraksi = (l0: number, b: number) => l0 * root(b);

export const PRESET = [
  { id: "jet", nama: "Jet 250 m/s", beta: 250 / C },
  { id: "gps", nama: "Satelit GPS", beta: 3874 / C },
  { id: "h5", nama: "0,5c", beta: 0.5 },
  { id: "h9", nama: "0,9c", beta: 0.9 },
  { id: "h99", nama: "0,99c", beta: 0.99 },
] as const;

/** Format selang detik dengan satuan terdekat (ns..hari), memakai koma desimal. */
export function fmtDurasi(s: number) {
  const a = Math.abs(s);
  const [v, u] = a === 0 ? [0, "s"] : a < 1e-6 ? [s * 1e9, "ns"] : a < 1e-3 ? [s * 1e6, "µs"] : a < 1 ? [s * 1e3, "ms"] : a < 120 ? [s, "s"] : a < 7200 ? [s / 60, "menit"] : a < 172800 ? [s / 3600, "jam"] : [s / 86400, "hari"];
  const d = Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2;
  return `${v.toFixed(d).replace(".", ",")} ${u}`;
}
