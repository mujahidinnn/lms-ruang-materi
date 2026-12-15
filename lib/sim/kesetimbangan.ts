// Kesetimbangan kimia: model kinetik deterministik. Laju maju = k1·∏[pereaksi]^v, laju balik = k2·∏[produk]^v.
export const R = 8.314; // J/(mol K)
export type Spesies = { nama: string; v: number }; // v < 0 pereaksi, v > 0 produk (koefisien reaksi)
export type Reaksi = {
  id: string; judul: string; spesies: Spesies[];
  dH: number; // kJ/mol (positif = endoterm)
  K0: number; T0: number; // Kc pada T0
  kg: number; // rata-rata geometrik k1 dan k2 (satuan model): k1 = kg·√K, k2 = kg/√K, jadi k1/k2 = K
  T: [number, number, number]; // min, maks, awal (K)
  awal: number[]; // konsentrasi awal (mol/L)
};

export const REAKSI: Reaksi[] = [
  { id: "n2o4", judul: "N₂O₄ ⇌ 2 NO₂", spesies: [{ nama: "N₂O₄", v: -1 }, { nama: "NO₂", v: 2 }], dH: 57, K0: 0.0059, T0: 298, kg: 0.34, T: [280, 400, 350], awal: [0.1, 0] },
  { id: "hi", judul: "H₂ + I₂ ⇌ 2 HI", spesies: [{ nama: "H₂", v: -1 }, { nama: "I₂", v: -1 }, { nama: "HI", v: 2 }], dH: -9.6, K0: 50, T0: 718, kg: 0.7, T: [600, 800, 718], awal: [0.1, 0.1, 0] },
];

// Van 't Hoff: ln(K2/K1) = -(ΔH/R)(1/T2 - 1/T1).
export const tetapan = (r: Reaksi, T: number) => r.K0 * Math.exp((-(r.dH * 1000) / R) * (1 / T - 1 / r.T0));

const pangkat = (r: Reaksi, c: number[], tanda: 1 | -1) =>
  r.spesies.reduce((p, s, i) => (s.v * tanda > 0 ? p * c[i] ** Math.abs(s.v) : p), 1);
// Hasil bagi reaksi Q = [produk]^v / [pereaksi]^v.
export const kuosien = (r: Reaksi, c: number[]) => pangkat(r, c, 1) / pangkat(r, c, -1);
export const k1 = (r: Reaksi, T: number) => r.kg * Math.sqrt(tetapan(r, T));
export const k2 = (r: Reaksi, T: number) => r.kg / Math.sqrt(tetapan(r, T));
export const lajuMaju = (r: Reaksi, c: number[], T: number) => k1(r, T) * pangkat(r, c, -1);
export const lajuBalik = (r: Reaksi, c: number[], T: number) => k2(r, T) * pangkat(r, c, 1);
export const lajuBersih = (r: Reaksi, c: number[], T: number) => lajuMaju(r, c, T) - lajuBalik(r, c, T);

export type Arah = "setimbang" | "kanan" | "kiri";
export function arah(r: Reaksi, c: number[], T: number, toleransi = 0.01): Arah {
  const q = kuosien(r, c), k = tetapan(r, T);
  if (Math.abs(q / k - 1) <= toleransi) return "setimbang";
  return q < k ? "kanan" : "kiri";
}

const geser = (r: Reaksi, c: number[], x: number) => c.map((ci, i) => Math.max(0, ci + r.spesies[i].v * x));
// Satu langkah RK4 pada variabel perkembangan reaksi; konsentrasi tak pernah negatif.
export function langkah(r: Reaksi, c: number[], T: number, dt: number): number[] {
  const f = (x: number) => lajuBersih(r, geser(r, c, x), T);
  const k1 = f(0), k2 = f((dt / 2) * k1), k3 = f((dt / 2) * k2), k4 = f(dt * k3);
  return geser(r, c, (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4));
}

// Komposisi setimbang dari komposisi c pada suhu T (bisekti pada laju bersih yang menurun terhadap x).
export function setimbang(r: Reaksi, c: number[], T: number): number[] {
  let lo = -Infinity, hi = Infinity;
  r.spesies.forEach((s, i) => {
    const batas = -c[i] / s.v; // x yang membuat c[i] jadi 0
    if (s.v > 0) lo = Math.max(lo, batas); else hi = Math.min(hi, batas);
  });
  for (let n = 0; n < 200; n++) {
    const mid = (lo + hi) / 2;
    if (lajuBersih(r, geser(r, c, mid), T) > 0) lo = mid; else hi = mid;
  }
  return geser(r, c, (lo + hi) / 2);
}

export const ubahKonsentrasi = (c: number[], i: number, delta: number) => c.map((x, j) => (j === i ? Math.max(0, x + delta) : x));
// Volume V0 -> V1 (suhu tetap): semua konsentrasi dikali V0/V1.
export const ubahVolume = (c: number[], V0: number, V1: number) => c.map((x) => (x * V0) / V1);
export const deltaMol = (r: Reaksi) => r.spesies.reduce((s, x) => s + x.v, 0);

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n: number) => (n === 1 ? "" : String(n).replace(/\d/g, (d) => SUP[+d]));
export const ekspresiK = (r: Reaksi) => {
  const sisi = (t: 1 | -1) => r.spesies.filter((s) => s.v * t > 0).map((s) => `[${s.nama}]${sup(Math.abs(s.v))}`).join("");
  return `${sisi(1)} / ${sisi(-1)}`;
};
