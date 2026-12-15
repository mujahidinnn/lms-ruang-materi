import { arDari } from "./kimia-data";
import { massaRumus, parseRumus } from "./reaksi";

export const NA = 6.02214076e23;
const R = 0.0820573661; // L·atm/(mol·K)
export type Kondisi = "STP" | "RTP";
export const SUHU: Record<Kondisi, number> = { STP: 273.15, RTP: 298.15 };
export const vMolar = (k: Kondisi) => (R * SUHU[k]) / 1; // tekanan 1 atm
export type Besaran = "massa" | "mol" | "partikel" | "volume";

export type Rumus = { ok: true; mr: number; atom: [string, number, number][] } | { ok: false; galat: string };
// atom: [simbol, jumlah, Ar]
export function analisis(teks: string): Rumus {
  const t = teks.trim();
  if (!t) return { ok: false, galat: "Ketik rumus kimia, misalnya H2O atau Ca(OH)2." };
  try {
    const a = parseRumus(t);
    return { ok: true, mr: massaRumus(t), atom: Object.entries(a).map(([s, n]) => [s, n, arDari(s)]) };
  } catch {
    return { ok: false, galat: `Rumus "${t}" tidak dikenali. Awali unsur dengan huruf kapital (NaCl, bukan nacl) dan tutup kurung.` };
  }
}

export type Nilai = { massa: number; mol: number; partikel: number; volume: number };
// Dari satu besaran, hitung yang lain. mr dalam g/mol.
export function konversi(dari: Besaran, x: number, mr: number, k: Kondisi): Nilai {
  const n = dari === "mol" ? x : dari === "massa" ? x / mr : dari === "partikel" ? x / NA : x / vMolar(k);
  return { mol: n, massa: n * mr, partikel: n * NA, volume: n * vMolar(k) };
}
