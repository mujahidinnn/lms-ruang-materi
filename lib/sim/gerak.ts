export const T_MAX = 10; // detik
export type Mode = "glb" | "glbb";

export const accel = (mode: Mode, a: number) => (mode === "glb" ? 0 : a);
export const pos = (v0: number, a: number, t: number) => v0 * t + 0.5 * a * t * t;
export const vel = (v0: number, a: number, t: number) => v0 + a * t;
// Luas trapesium di bawah kurva v-t sampai t (eksak, v linear) = perpindahan.
export const area = (v0: number, a: number, t: number) => ((v0 + vel(v0, a, t)) / 2) * t;

// Rentang nilai fn(0..T_MAX) yang selalu memuat 0.
export function extent(fn: (t: number) => number, n = 40): [number, number] {
  let lo = 0, hi = 0;
  for (let i = 0; i <= n; i++) {
    const y = fn((i / n) * T_MAX);
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
  }
  return hi === lo ? [-1, 1] : [lo, hi];
}

export type Kind = "diam" | "tetap" | "cepat" | "lambat" | "mulai" | "balik";
export function kind(v0: number, a: number, t: number): Kind {
  const v = vel(v0, a, t), e = 1e-9;
  if (Math.abs(a) < e) return Math.abs(v) < e ? "diam" : "tetap";
  if (Math.abs(v) < e) return t < e ? "mulai" : "balik";
  return v * a > 0 ? "cepat" : "lambat";
}

export const MESSAGE: Record<Kind, string> = {
  diam: "Benda diam: v = 0 dan a = 0, jadi posisinya tidak berubah.",
  tetap: "GLB: kecepatan tetap, grafik v-t datar dan grafik x-t berupa garis lurus.",
  cepat: "Dipercepat: v dan a searah, jadi kelajuan makin besar dan grafik x-t melengkung.",
  lambat: "Diperlambat: a berlawanan arah dengan v, jadi kelajuan terus berkurang.",
  mulai: "Mulai dari diam; percepatan akan menambah kecepatan tiap detik.",
  balik: "Kecepatan sesaat nol: benda berhenti sebentar lalu berbalik arah.",
};
