// Bandul sederhana: θ'' = -(g/L) sin θ, velocity Verlet (simplektik, energi stabil).
export type Pend = { th: number; w: number; t: number; cross: number; t0: number; T: number; n: number };

export const G_EARTH = 9.8;
export const periodSmall = (L: number, g: number) => 2 * Math.PI * Math.sqrt(L / g);

// Periode eksak: T = T0 / AGM(1, cos(θ0/2)).
export function periodExact(L: number, g: number, deg: number) {
  let a = 1, b = Math.cos((deg * Math.PI) / 360);
  for (let i = 0; i < 20; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  return periodSmall(L, g) / a;
}

// n = jumlah ayunan penuh yang diukur dengan stopwatch (lewat θ=0 ke arah bawah).
export const create = (deg: number, n = 10): Pend => ({ th: (deg * Math.PI) / 180, w: 0, t: 0, cross: 0, t0: 0, T: 0, n });

export function step(s: Pend, L: number, g: number, dt: number) {
  const a0 = -(g / L) * Math.sin(s.th);
  const prev = s.th;
  s.th += s.w * dt + 0.5 * a0 * dt * dt;
  s.w += 0.5 * (a0 - (g / L) * Math.sin(s.th)) * dt;
  const tPrev = s.t;
  s.t += dt;
  if (!s.T && prev > 0 && s.th <= 0) {
    const tc = tPrev + (dt * prev) / (prev - s.th); // interpolasi linear
    s.cross++;
    if (s.cross === 1) s.t0 = tc;
    else if (s.cross === s.n + 1) s.T = (tc - s.t0) / s.n;
  }
}

export function measure(L: number, g: number, deg: number, n = 10, dt = 1 / 240) {
  const s = create(deg, n);
  while (!s.T && s.t < 600) step(s, L, g, dt);
  return s.T;
}
