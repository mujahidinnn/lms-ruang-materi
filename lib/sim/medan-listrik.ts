export const K = 8.9875517923e9; // N m²/C²
export const SIZE = 0.5; // sisi bidang (m)
export const MAX_CHARGES = 5;
export const SOFT = 0.02; // jarak pelunak (m) agar medan tidak meledak di muatan

export type Charge = { x: number; y: number; q: number }; // q dalam µC
export type Probe = { x: number; y: number; vx: number; vy: number };

export const num = (x: number, d = 2) => x.toFixed(d).replace(".", ",");

// Besaran + awalan SI untuk angka yang rentangnya lebar.
export function si(x: number, unit: string) {
  const a = Math.abs(x);
  const [v, p] = a >= 1e6 ? [x / 1e6, "M"] : a >= 1e3 ? [x / 1e3, "k"] : a >= 1 || a === 0 ? [x, ""] : a >= 1e-3 ? [x * 1e3, "m"] : [x * 1e6, "µ"];
  return `${num(v, Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2)} ${p}${unit}`;
}

// Gaya Coulomb antar dua muatan (µC) pada jarak r (m); positif = tolak-menolak.
export const coulomb = (q1: number, q2: number, r: number) => (r > 0 ? (K * q1 * q2 * 1e-12) / (r * r) : 0);

// Medan listrik di (x, y), N/C.
export function fieldAt(cs: Charge[], x: number, y: number) {
  let ex = 0, ey = 0;
  for (const c of cs) {
    const dx = x - c.x, dy = y - c.y;
    const r2 = dx * dx + dy * dy + SOFT * SOFT;
    const r = Math.sqrt(r2);
    const k = (K * c.q * 1e-6) / (r2 * r);
    ex += k * dx;
    ey += k * dy;
  }
  return { ex, ey, e: Math.hypot(ex, ey) };
}

export const PRESETS: Record<string, Charge[]> = {
  dipol: [{ x: 0.18, y: 0.25, q: 2 }, { x: 0.32, y: 0.25, q: -2 }],
  sejenis: [{ x: 0.18, y: 0.25, q: 2 }, { x: 0.32, y: 0.25, q: 2 }],
};

// Muatan uji: +0,1 µC, 1 g. Semi-implisit Euler + redaman ringan + pantul di dinding.
export const PROBE_Q = 1e-7;
export const PROBE_M = 1e-3;
export function stepProbe(p: Probe, cs: Charge[], dt: number): Probe {
  const { ex, ey } = fieldAt(cs, p.x, p.y);
  let vx = (p.vx + ((PROBE_Q * ex) / PROBE_M) * dt) * (1 - 0.6 * dt);
  let vy = (p.vy + ((PROBE_Q * ey) / PROBE_M) * dt) * (1 - 0.6 * dt);
  const sp = Math.hypot(vx, vy);
  if (sp > 3) { vx *= 3 / sp; vy *= 3 / sp; } // batas kecepatan untuk tampilan
  let x = p.x + vx * dt, y = p.y + vy * dt;
  if (x < 0 || x > SIZE) { vx = -0.5 * vx; x = x < 0 ? 0 : SIZE; }
  if (y < 0 || y > SIZE) { vy = -0.5 * vy; y = y < 0 ? 0 : SIZE; }
  return { x, y, vx, vy };
}

// Pasangan terdekat (untuk readout gaya Coulomb).
export function nearestPair(cs: Charge[]) {
  let best: { a: Charge; b: Charge; r: number } | null = null;
  for (let i = 0; i < cs.length; i++)
    for (let j = i + 1; j < cs.length; j++) {
      const r = Math.hypot(cs[i].x - cs[j].x, cs[i].y - cs[j].y);
      if (!best || r < best.r) best = { a: cs[i], b: cs[j], r };
    }
  return best;
}
