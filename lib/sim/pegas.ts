// Massa-pegas: m x'' = -k x - c v (x dari titik setimbang), integrator RK4.
export const G = 9.8;
export type Spring = { x: number; v: number; t: number };
export type Params = { m: number; k: number; c: number };

export const period = (m: number, k: number) => 2 * Math.PI * Math.sqrt(m / k);
export const frequency = (m: number, k: number) => 1 / period(m, k);
export const criticalDamping = (m: number, k: number) => 2 * Math.sqrt(m * k);
export const energy = (s: Spring, p: Params) => 0.5 * p.k * s.x * s.x + 0.5 * p.m * s.v * s.v;
export const create = (x0: number): Spring => ({ x: x0, v: 0, t: 0 });

// Hukum Hooke untuk beban tergantung: F = m g = k Δx.
export const hooke = (m: number, k: number) => ({ f: m * G, dx: (m * G) / k });

export function step(s: Spring, p: Params, dt: number) {
  const a = (x: number, v: number) => (-p.k * x - p.c * v) / p.m;
  const k1x = s.v, k1v = a(s.x, s.v);
  const k2x = s.v + (dt / 2) * k1v, k2v = a(s.x + (dt / 2) * k1x, k2x);
  const k3x = s.v + (dt / 2) * k2v, k3v = a(s.x + (dt / 2) * k2x, k3x);
  const k4x = s.v + dt * k3v, k4v = a(s.x + dt * k3x, k4x);
  s.x += (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
  s.v += (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  s.t += dt;
}
