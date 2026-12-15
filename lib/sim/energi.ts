// Kereta di lintasan bukit: Ep + Ek + kalor gesekan. Koordinat x (m) mendatar, tinggi h(x).
export const G = 9.8;
export const TRACK_W = 11;
export const PEAK2_X = 8.5;
export const H1 = 5; // tinggi bukit pertama (m), titik awal di sisi kanannya
export const X_MIN = 0.3;
export const X_MAX = 3.5;

const gauss = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));
const dg = (x: number, c: number, w: number) => (-2 * (x - c)) / (w * w) * gauss(x, c, w);
const ddg = (x: number, c: number, w: number) => ((4 * (x - c) ** 2) / w ** 4 - 2 / (w * w)) * gauss(x, c, w);

export const height = (x: number, top2: number) => H1 * gauss(x, 0, 1.8) + top2 * gauss(x, PEAK2_X, 1.3);
const slope = (x: number, top2: number) => H1 * dg(x, 0, 1.8) + top2 * dg(x, PEAK2_X, 1.3);
const curve = (x: number, top2: number) => H1 * ddg(x, 0, 1.8) + top2 * ddg(x, PEAK2_X, 1.3);

// done: 0 jalan, 1 lolos melewati bukit 2, 2 berhenti.
export type Coaster = { x: number; u: number; t: number; m: number; mu: number; top2: number; e0: number; done: 0 | 1 | 2; back: boolean };

export function create(x0: number, m: number, mu: number, top2: number): Coaster {
  return { x: x0, u: 0, t: 0, m, mu, top2, e0: m * G * height(x0, top2), done: 0, back: false };
}

// Ubah massa saat jalan: semua energi ikut berskala.
export function setMass(s: Coaster, m: number) {
  s.e0 *= m / s.m;
  s.m = m;
}

// u = laju sepanjang lintasan. Gaya normal per massa = g cosθ + κ u² (κ = kelengkungan).
function f(x: number, u: number, mu: number, top2: number): [number, number] {
  const a = slope(x, top2);
  const q = Math.sqrt(1 + a * a);
  const N = Math.max(0, G / q + (curve(x, top2) * u * u) / q ** 3);
  return [u / q, (-G * a) / q - mu * N * Math.sign(u)];
}

export function step(s: Coaster, dt: number) {
  if (s.done) return;
  const a0 = slope(s.x, s.top2);
  if (s.u === 0 && Math.abs(a0) <= Math.max(s.mu, 1e-9)) { s.done = 2; return; }
  const [mu, tp] = [s.mu, s.top2];
  const [k1x, k1u] = f(s.x, s.u, mu, tp);
  const [k2x, k2u] = f(s.x + (dt / 2) * k1x, s.u + (dt / 2) * k1u, mu, tp);
  const [k3x, k3u] = f(s.x + (dt / 2) * k2x, s.u + (dt / 2) * k2u, mu, tp);
  const [k4x, k4u] = f(s.x + dt * k3x, s.u + dt * k3u, mu, tp);
  const u0 = s.u;
  s.x += (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
  s.u += (dt / 6) * (k1u + 2 * k2u + 2 * k3u + k4u);
  s.t += dt;
  if (u0 * s.u < 0) {
    if (s.x > 5 && u0 > 0) s.back = true;
    if (mu > 0 && Math.abs(slope(s.x, tp)) <= mu) s.u = 0; // gesekan statis menahan
  }
  if (s.x < 0) { s.x = -s.x; s.u = -s.u; } // dinding kiri, puncak datar
  if (s.x >= TRACK_W) s.done = 1;
}

export function energies(s: Coaster) {
  const ep = s.m * G * height(s.x, s.top2);
  const ek = 0.5 * s.m * s.u * s.u;
  const em = ep + ek;
  return { ep, ek, em, heat: s.mu > 0 ? Math.max(0, s.e0 - em) : 0 };
}

// Energi yang dibutuhkan untuk mencapai puncak bukit kedua.
export const needed = (s: Coaster) => s.m * G * height(PEAK2_X, s.top2);
