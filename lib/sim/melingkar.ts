// Gerak melingkar beraturan (GMB), berlawanan arah jarum jam.
export const omega = (T: number) => (2 * Math.PI) / T;
export const speed = (r: number, T: number) => omega(T) * r;
export const centripetal = (r: number, T: number) => omega(T) ** 2 * r; // = v^2 / r
export const force = (m: number, r: number, T: number) => m * centripetal(r, T);
export const freq = (T: number) => 1 / T;

export interface Orbit { theta: number; free: boolean; x: number; y: number; vx: number; vy: number }
export const start = (): Orbit => ({ theta: 0, free: false, x: 0, y: 0, vx: 0, vy: 0 });

export const point = (s: Orbit, r: number) => (s.free ? { x: s.x, y: s.y } : { x: r * Math.cos(s.theta), y: r * Math.sin(s.theta) });

// Tali putus: benda lepas lurus searah garis singgung dengan kecepatan v.
export function release(s: Orbit, r: number, T: number): Orbit {
  if (s.free) return s;
  const v = speed(r, T), p = point(s, r);
  return { ...s, free: true, x: p.x, y: p.y, vx: -v * Math.sin(s.theta), vy: v * Math.cos(s.theta) };
}

export function advance(s: Orbit, T: number, dt: number): Orbit {
  return s.free ? { ...s, x: s.x + s.vx * dt, y: s.y + s.vy * dt } : { ...s, theta: s.theta + omega(T) * dt };
}
