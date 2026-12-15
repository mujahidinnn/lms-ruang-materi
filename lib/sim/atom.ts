import { unsurZ } from "./kimia-data";
import { elektronPerKulit } from "./tabel-periodik";

export type Atom = { p: number; n: number; e: number };
export const MAKS_P = 118, MAKS_N = 180, MAKS_E = 118;

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const rapikan = (a: Atom): Atom => ({ p: clamp(a.p, 1, MAKS_P), n: clamp(a.n, 0, MAKS_N), e: clamp(a.e, 0, MAKS_E) });

// Atom netral isotop paling umum: neutron = Ar dibulatkan - Z.
export const atomUnsur = (z: number): Atom => ({ p: z, n: Math.round(unsurZ(z).ar) - z, e: z });

export const nomorMassa = (a: Atom) => a.p + a.n;
export const muatan = (a: Atom) => a.p - a.e;
export const kulit = (a: Atom) => elektronPerKulit(a.e);

export function muatanTeks(q: number) {
  if (q === 0) return "0";
  const m = Math.abs(q);
  return `${m === 1 ? "" : m}${q > 0 ? "+" : "−"}`;
}

export type Status = {
  simbol: string; nama: string; massa: number; muatan: number;
  jenis: "netral" | "kation" | "anion";
  isotop: "umum" | "lain";
  nuklida: string; // mis. "karbon-14"
};

export function status(a: Atom): Status {
  const u = unsurZ(a.p), q = muatan(a), A = nomorMassa(a);
  return {
    simbol: u.simbol, nama: u.nama, massa: A, muatan: q,
    jenis: q === 0 ? "netral" : q > 0 ? "kation" : "anion",
    isotop: Math.abs(A - u.ar) < 1 ? "umum" : "lain",
    nuklida: `${u.nama.toLowerCase()}-${A}`,
  };
}

// Kalimat umpan balik satu baris.
export function umpanBalik(a: Atom): string {
  const s = status(a), q = Math.abs(s.muatan);
  const ion = s.jenis === "netral" ? `atom ${s.simbol} netral` : s.jenis === "kation" ? `kation ${s.simbol}${muatanTeks(s.muatan)} (melepas ${q} elektron)` : `anion ${s.simbol}${muatanTeks(s.muatan)} (menerima ${q} elektron)`;
  const iso = s.isotop === "umum" ? "" : `, berupa isotop ${s.nuklida} dengan ${a.n} neutron`;
  return `Ini ${ion}${iso}.`;
}
