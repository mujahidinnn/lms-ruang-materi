export const GRAV = { Bumi: 9.8, Bulan: 1.62, Mars: 3.71 } as const;
export type Planet = keyof typeof GRAV;
export const TARGETS = [30, 50, 70, 90]; // jarak target (m)
export const TARGET_R = 2; // toleransi kena (m)

const rad = (d: number) => (d * Math.PI) / 180;

// Tanpa hambatan udara: x = vx t, y = h0 + vy t - g t^2 / 2.
export function flight(angle: number, v0: number, h0: number, g: number) {
  const vx = v0 * Math.cos(rad(angle)), vy = v0 * Math.sin(rad(angle));
  const T = (vy + Math.sqrt(vy * vy + 2 * g * h0)) / g;
  return { vx, vy, T, range: vx * T, hmax: h0 + (vy > 0 ? (vy * vy) / (2 * g) : 0) };
}
export type Flight = ReturnType<typeof flight>;

export const at = (f: Flight, h0: number, g: number, t: number) => ({
  x: f.vx * t,
  y: Math.max(0, h0 + f.vy * t - 0.5 * g * t * t),
});

export function path(f: Flight, h0: number, g: number, n = 60) {
  return Array.from({ length: n + 1 }, (_, i) => at(f, h0, g, (i / n) * f.T));
}

export const hit = (range: number, target: number) => Math.abs(range - target) <= TARGET_R;
