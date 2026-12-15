export const G = 9.8;
export const SURFACES = {
  es: { label: "Es", mus: 0.1, muk: 0.03 },
  kayu: { label: "Kayu", mus: 0.5, muk: 0.3 },
  karet: { label: "Karet", mus: 0.9, muk: 0.7 },
} as const;
export type Surface = keyof typeof SURFACES;

export interface Body { x: number; v: number }

export function limits(m: number, surf: Surface) {
  const N = m * G, s = SURFACES[surf];
  return { w: m * G, N, fsMax: s.mus * N, fk: s.muk * N };
}

// Diam bila v = 0 dan F <= fs maks; selain itu bergerak dengan gesekan kinetis.
export const isMoving = (v: number, F: number, fsMax: number) => v > 0 || F > fsMax;

export function forces(m: number, F: number, surf: Surface, v: number) {
  const l = limits(m, surf);
  const moving = isMoving(v, F, l.fsMax);
  const f = moving ? l.fk : F; // gesekan statis melawan F persis
  return { ...l, moving, f, a: moving ? (F - l.fk) / m : 0 };
}

export function step(s: Body, m: number, F: number, surf: Surface, dt: number): Body {
  const { moving, a } = forces(m, F, surf, s.v);
  if (!moving) return { x: s.x, v: 0 };
  const v = Math.max(0, s.v + a * dt);
  return { x: s.x + ((s.v + v) / 2) * dt, v };
}
