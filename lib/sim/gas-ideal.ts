export const R = 8.314462618; // J/(mol K)
export const MOL_PER_PARTICLE = 0.005; // satu partikel di layar mewakili 0,005 mol
export const MOLAR_MASS = 0.028; // kg/mol (N₂)
export const V_MIN = 1, V_MAX = 5; // liter
export const T_MIN = 100, T_MAX = 600; // K

export type Mode = "isotermal" | "isobarik" | "isokhorik";
export type Part = { x: number; y: number; ux: number; uy: number }; // posisi 0..1 (x terhadap lebar), arah satuan

export const num = (x: number, d = 2) => x.toFixed(d).replace(".", ",");
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

// P = nRT / V ; V dalam liter, hasil dalam Pa.
export const pressure = (n: number, T: number, VL: number) => (VL > 0 ? (n * R * T) / (VL * 1e-3) : 0);
export const volumeFor = (n: number, T: number, P: number) => (P > 0 ? (n * R * T) / P * 1e3 : 0);
export const vrms = (T: number) => Math.sqrt((3 * R * T) / MOLAR_MASS);

// Terapkan masukan pengguna menurut mode; hasilnya selalu di dalam batas geser.
export function apply(mode: Mode, s: { n: number; T: number; V: number }, p0: number, input: { T?: number; V?: number; n?: number }) {
  const n = input.n ?? s.n;
  if (mode === "isotermal") return { n, T: s.T, V: clamp(input.V ?? s.V, V_MIN, V_MAX) };
  if (mode === "isokhorik") return { n, T: clamp(input.T ?? s.T, T_MIN, T_MAX), V: s.V };
  // isobarik: tekanan tetap p0, V mengikuti T (dan n); T disesuaikan bila V mentok.
  const T0 = clamp(input.T ?? s.T, T_MIN, T_MAX);
  const V = clamp(volumeFor(n, T0, p0), V_MIN, V_MAX);
  return { n, T: clamp((p0 * V * 1e-3) / (n * R), T_MIN, T_MAX), V };
}

export function makeParts(count: number, seed = 7): Part[] {
  let a = seed;
  const rnd = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
  return Array.from({ length: count }, () => {
    const t = rnd() * 2 * Math.PI;
    return { x: rnd(), y: rnd(), ux: Math.cos(t), uy: Math.sin(t) };
  });
}

// Satu langkah waktu tetap. Kotak: lebar w (0..1 dari lebar penuh), tinggi tetap 1; kelajuan `speed` (satuan kotak/s).
// Mengembalikan jumlah tumbukan dengan piston (dinding kanan).
export function step(ps: Part[], dt: number, w: number, aspect: number, speed: number) {
  let hits = 0;
  for (const p of ps) {
    p.x += (p.ux * speed * dt) / aspect;
    p.y += p.uy * speed * dt;
    if (p.x < 0) { p.x = -p.x; p.ux = Math.abs(p.ux); }
    if (p.x > w) { p.x = Math.max(0, 2 * w - p.x); p.ux = -Math.abs(p.ux); hits++; }
    if (p.y < 0) { p.y = -p.y; p.uy = Math.abs(p.uy); }
    if (p.y > 1) { p.y = 2 - p.y; p.uy = -Math.abs(p.uy); }
    p.y = clamp(p.y, 0, 1);
  }
  return hits;
}

// Kelajuan tampilan ∝ √T (300 K -> 0,9 kotak/s).
export const speedFor = (T: number) => 0.9 * Math.sqrt(T / 300);
