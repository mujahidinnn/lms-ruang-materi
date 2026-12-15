export const E = 1.602176634e-19; // C
export const ME = 9.1093837015e-31; // kg

export const num = (x: number, d = 2) => x.toFixed(d).replace(".", ",");
export function len(x: number) {
  const a = Math.abs(x);
  const [v, u] = a >= 1 ? [x, "m"] : a >= 1e-2 ? [x * 1e2, "cm"] : a >= 1e-3 ? [x * 1e3, "mm"] : a >= 1e-6 ? [x * 1e6, "µm"] : [x * 1e9, "nm"];
  return `${num(v, Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2)} ${u}`;
}
export function dur(x: number) {
  const a = Math.abs(x);
  const [v, u] = a >= 1 ? [x, "s"] : a >= 1e-3 ? [x * 1e3, "ms"] : a >= 1e-6 ? [x * 1e6, "µs"] : [x * 1e9, "ns"];
  return `${num(v, Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2)} ${u}`;
}

// q dalam kelipatan e (bertanda), m dalam kg, v dalam m/s, B dalam T (tanpa tanda).
export const radius = (qe: number, m: number, v: number, B: number) => (qe !== 0 && B > 0 ? (m * v) / (Math.abs(qe) * E * B) : Infinity);
export const period = (qe: number, m: number, B: number) => (qe !== 0 && B > 0 ? (2 * Math.PI * m) / (Math.abs(qe) * E * B) : Infinity);
// Besar gaya F = |q| v B (v tegak lurus B).
export const force = (qe: number, v: number, B: number) => Math.abs(qe) * E * v * B;

// Arah medan: +1 keluar bidang, -1 masuk bidang. Partikel mulai di titik asal bergerak ke +x (y ke atas).
// F = q v × B -> (0, -q v Bz). Mengembalikan posisi, kecepatan, arah gaya (satuan) pada fase sudut θ = ωt.
export function orbit(qe: number, bz: 1 | -1, r: number, theta: number) {
  const s = Math.sign(qe * bz); // 0 = lurus
  if (s === 0 || !isFinite(r)) return { x: theta * (isFinite(r) ? r : 1), y: 0, vx: 1, vy: 0, fx: 0, fy: 0, s: 0 };
  // s>0: searah jarum jam, pusat di (0,-r). s<0: berlawanan, pusat di (0,+r).
  const phi = s > 0 ? Math.PI / 2 - theta : -Math.PI / 2 + theta;
  const x = r * Math.cos(phi), y = -s * r + r * Math.sin(phi);
  const vx = -s * Math.sin(phi), vy = s * Math.cos(phi);
  return { x, y, vx, vy, fx: -x / r, fy: (-s * r - y) / r, s };
}
