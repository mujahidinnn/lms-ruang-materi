import { rad } from "./angka";

export type Gel = { a: number; f: number; lam: number; phi: number }; // m, Hz, m, derajat

export const speed = (w: Gel) => w.f * w.lam;
export const y = (w: Gel, x: number, t: number) => w.a * Math.sin(2 * Math.PI * (x / w.lam - w.f * t) + rad(w.phi));
export const total = (a: Gel, b: Gel, x: number, t: number) => y(a, x, t) + y(b, x, t);
export const beatHz = (a: Gel, b: Gel) => Math.abs(a.f - b.f);

export type Jenis = "konstruktif" | "destruktif" | "sebagian" | "layangan" | "campuran";

// Amplitudo hasil hanya bermakna untuk dua gelombang identik frekuensi dan panjang gelombangnya.
export function kondisi(a: Gel, b: Gel): { jenis: Jenis; amp: number | null } {
  if (Math.abs(a.f - b.f) < 0.005 && Math.abs(a.lam - b.lam) < 0.005) {
    const sel = Math.abs((((a.phi - b.phi + 180) % 360) + 360) % 360 - 180); // beda fase 0..180
    const amp = Math.sqrt(a.a ** 2 + b.a ** 2 + 2 * a.a * b.a * Math.cos(rad(sel)));
    return { jenis: sel < 10 ? "konstruktif" : sel > 170 ? "destruktif" : "sebagian", amp };
  }
  const bt = beatHz(a, b);
  return { jenis: bt > 0 && bt <= 0.5 * Math.min(a.f, b.f) ? "layangan" : "campuran", amp: null };
}

const W: Gel = { a: 1, f: 1, lam: 4, phi: 0 };
export const PRESETS: Record<"konstruktif" | "destruktif" | "layangan", [Gel, Gel]> = {
  konstruktif: [W, { ...W }],
  destruktif: [W, { ...W, phi: 180 }],
  layangan: [W, { ...W, f: 1.3, lam: 4 / 1.3 }], // v sama = 4 m/s
};
