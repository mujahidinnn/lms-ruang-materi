// Pemisahan campuran: distilasi (etanol-air model Raoult ideal, garam-air, minyak bumi), filtrasi, penguapan, kromatografi kertas.
export const TD_ETANOL = 78.37;
export const TD_AIR = 100;
export const P_ATM = 760; // mmHg
// Antoine log10 P(mmHg) = A - B/(C+T), T dalam °C (NIST).
const ANT = { etanol: [8.20417, 1642.89, 230.3], air: [8.07131, 1730.63, 233.426] } as const;
const antoine = ([A, B, C]: readonly number[], T: number) => 10 ** (A - B / (C + T));
export const pEtanol = (T: number) => antoine(ANT.etanol, T);
export const pAir = (T: number) => antoine(ANT.air, T);
export const tekananCampuran = (x: number, T: number) => x * pEtanol(T) + (1 - x) * pAir(T);

// Titik didih (tekanan 760 mmHg) campuran dengan fraksi mol etanol x: x·P°E + (1-x)·P°A = 760.
export function titikDidih(x: number): number {
  let lo = 50, hi = 110;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (tekananCampuran(x, mid) < P_ATM) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
// Fraksi mol etanol di fase uap (hukum Dalton): y = x·P°E / P.
export const uap = (x: number) => (x * pEtanol(titikDidih(x))) / P_ATM;

const M_E = 46.07, M_A = 18.015, RHO_E = 0.789;
export const molDariVolume = (persenEtanol: number) => [(persenEtanol * RHO_E) / M_E, ((100 - persenEtanol) * 1) / M_A] as const;
export const fraksiMol = (persenEtanol: number) => { const [e, a] = molDariVolume(persenEtanol); return e / (e + a); };

export type Campuran = "etanol" | "garam" | "minyak";
export const FRAKSI_MINYAK = [
  { nama: "Gas (C₁–C₄)", lo: 20, hi: 40, bagian: 0.05, warna: "#7dd3fc" },
  { nama: "Bensin (C₅–C₁₀)", lo: 40, hi: 180, bagian: 0.25, warna: "#fde68a" },
  { nama: "Kerosin (C₁₁–C₁₅)", lo: 180, hi: 260, bagian: 0.15, warna: "#fdba74" },
  { nama: "Solar (C₁₅–C₂₀)", lo: 260, hi: 350, bagian: 0.2, warna: "#c08457" },
] as const; // sisanya (35%) residu: aspal, lilin, pelumas
export const T_MAKS_MINYAK = 400;
const T_AWAL = 25, PANAS = 4, PANAS_MINYAK = 6, LAJU_MOL = 0.12, LAJU_AIR = 2;
const Kb = 0.512, M_NACL = 58.44, JENUH_NACL = 0.36; // g garam per g air

export type Distilasi = { mix: Campuran; T: number; a: number; b: number; da: number; db: number; selesai: boolean };
// etanol: a,b = mol etanol,air di labu; da,db = di penampung. garam: a = g air, b = g garam, da = g distilat.
export function mulai(mix: Campuran, persenEtanol = 40): Distilasi {
  if (mix === "etanol") { const [a, b] = molDariVolume(persenEtanol); return { mix, T: T_AWAL, a, b, da: 0, db: 0, selesai: false }; }
  if (mix === "garam") return { mix, T: T_AWAL, a: 100, b: 3.5, da: 0, db: 0, selesai: false };
  return { mix, T: T_AWAL, a: 0, b: 0, da: 0, db: 0, selesai: false };
}
export const titikDidihLabu = (d: Distilasi) =>
  d.mix === "etanol" ? titikDidih(d.a / (d.a + d.b)) : d.mix === "garam" ? TD_AIR + 2 * Kb * (d.b / M_NACL) / (d.a / 1000) : T_MAKS_MINYAK;
export const komposisiUap = (d: Distilasi) => (d.mix === "etanol" ? uap(d.a / (d.a + d.b)) : 0);
export const terkumpul = (d: Distilasi) => FRAKSI_MINYAK.map((f) => f.bagian * Math.min(1, Math.max(0, (d.T - f.lo) / (f.hi - f.lo))));

// Satu langkah dt detik dengan daya pemanas 0..1 (mengubah d).
export function langkah(d: Distilasi, dt: number, daya: number): Distilasi {
  if (d.selesai || daya <= 0) return d;
  if (d.mix === "minyak") {
    d.T = Math.min(T_MAKS_MINYAK, d.T + PANAS_MINYAK * daya * dt);
    d.selesai = d.T >= T_MAKS_MINYAK;
    return d;
  }
  const tb = titikDidihLabu(d);
  if (d.T < tb - 0.01) { d.T = Math.min(tb, d.T + PANAS * daya * dt); return d; }
  d.T = tb;
  if (d.mix === "etanol") {
    const y = komposisiUap(d), dn = Math.min(LAJU_MOL * daya * dt, d.a + d.b);
    const e = Math.min(d.a, dn * y), w = Math.min(d.b, dn * (1 - y));
    d.a -= e; d.b -= w; d.da += e; d.db += w;
    d.selesai = d.a + d.b < 0.05;
  } else {
    const w = LAJU_AIR * daya * dt;
    d.a -= w; d.da += w;
    d.selesai = d.a <= d.b / JENUH_NACL; // garam mulai mengkristal
  }
  return d;
}
export const volumeDistilat = (d: Distilasi) =>
  d.mix === "etanol" ? (d.da * M_E) / RHO_E + d.db * M_A : d.mix === "garam" ? d.da : terkumpul(d).reduce((s, v) => s + v, 0) * 100;
// % volume etanol di penampung (hampir; tanpa kontraksi volume).
export const persenEtanolDistilat = (d: Distilasi) => { const e = (d.da * M_E) / RHO_E, t = e + d.db * M_A; return t > 0 ? (100 * e) / t : 0; };

// Kromatografi kertas.
export const rf = (jarakZat: number, jarakPelarut: number) => (jarakPelarut > 0 ? jarakZat / jarakPelarut : 0);
export const jarakZat = (nilaiRf: number, jarakPelarut: number) => nilaiRf * jarakPelarut;
export const SAMPEL = [
  { id: "hitam", nama: "Tinta hitam", zat: [{ nama: "kuning", rf: 0.85, warna: "#facc15" }, { nama: "merah", rf: 0.55, warna: "#f87171" }, { nama: "biru", rf: 0.28, warna: "#60a5fa" }] },
  { id: "hijau", nama: "Spidol hijau", zat: [{ nama: "kuning", rf: 0.8, warna: "#facc15" }, { nama: "biru", rf: 0.45, warna: "#60a5fa" }] },
  { id: "daun", nama: "Ekstrak daun", zat: [{ nama: "karoten", rf: 0.95, warna: "#fb923c" }, { nama: "klorofil a", rf: 0.65, warna: "#4ade80" }, { nama: "klorofil b", rf: 0.45, warna: "#86efac" }, { nama: "xantofil", rf: 0.25, warna: "#fde047" }] },
] as const;

// Filtrasi: partikel tertahan bila lebih besar daripada pori saring (µm).
export const tertahan = (ukuran: number, pori: number) => ukuran > pori;
export const ZAT_SARING = [{ nama: "Pasir", um: 100 }, { nama: "Kapur halus", um: 10 }, { nama: "Garam terlarut", um: 0.001 }] as const;
export const PORI = [{ nama: "Saringan kasar", um: 150 }, { nama: "Kertas saring biasa", um: 20 }, { nama: "Kertas saring halus", um: 2 }] as const;

// Penguapan larutan garam: frac = bagian air yang sudah menguap (0..1).
export function penguapan(garam: number, air: number, frac: number) {
  const sisa = air * (1 - frac), kristal = Math.max(0, garam - JENUH_NACL * sisa);
  return { air: sisa, kristal, terlarut: garam - kristal };
}
