// Tumbukan 1D dengan koefisien restitusi e (0 = tidak lenting, 1 = lenting sempurna).
export const TRACK = 12;
export const width = (m: number) => 0.6 + 0.25 * m;

export function collide(m1: number, v1: number, m2: number, v2: number, e: number) {
  const p = m1 * v1 + m2 * v2;
  const M = m1 + m2;
  return { v1: (p - m2 * e * (v1 - v2)) / M, v2: (p + m1 * e * (v1 - v2)) / M };
}
export const momentum = (m1: number, v1: number, m2: number, v2: number) => m1 * v1 + m2 * v2;
export const kinetic = (m1: number, v1: number, m2: number, v2: number) => 0.5 * m1 * v1 * v1 + 0.5 * m2 * v2 * v2;

export const PRESETS = [
  { label: "Lenting sempurna", m1: 2, v1: 3, m2: 1, v2: 0, e: 1 },
  { label: "Tidak lenting sama sekali", m1: 2, v1: 3, m2: 1, v2: 0, e: 0 },
  { label: "Lenting sebagian", m1: 2, v1: 3, m2: 1, v2: 0, e: 0.5 },
];

export type Blocks = { x1: number; x2: number; v1: number; v2: number; t: number; hit: number; done: boolean; m1: number; m2: number; e: number };
// x = tepi kiri balok.
export const create = (m1: number, v1: number, m2: number, v2: number, e: number): Blocks =>
  ({ x1: 1, x2: 6, v1, v2, t: 0, hit: -1, done: false, m1, m2, e });

export function step(s: Blocks, dt: number) {
  if (s.done) return;
  s.x1 += s.v1 * dt;
  s.x2 += s.v2 * dt;
  s.t += dt;
  if (s.hit < 0 && s.x1 + width(s.m1) >= s.x2 && s.v1 > s.v2) {
    const r = collide(s.m1, s.v1, s.m2, s.v2, s.e);
    s.x1 = s.x2 - width(s.m1);
    [s.v1, s.v2, s.hit] = [r.v1, r.v2, s.t];
  }
  if (s.x1 < 0 || s.x2 + width(s.m2) > TRACK || s.t > 8 || (s.hit >= 0 && s.t - s.hit > 1.5)) s.done = true;
}
