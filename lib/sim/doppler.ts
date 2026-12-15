import { deg } from "./angka";

export const V = 343; // m/s, bunyi di udara ±20 °C

// vp = laju pendengar mendekati sumber. Sumber bergerak ke arah pendengar depan.
export const freqFront = (f: number, vs: number, vp = 0, v = V) => (vs >= v ? null : (f * (v + vp)) / (v - vs));
export const freqBack = (f: number, vs: number, vp = 0, v = V) => (f * (v + vp)) / (v + vs);
export const machAngle = (m: number) => (m > 1 ? deg(Math.asin(1 / m)) : null);

export type Ring = { x: number; r: number };
// Muka gelombang tanpa state: sumber melaju dari x0, memancar tiap T detik, bunyi c px/s.
export function rings(t: number, vsPx: number, c: number, T: number, x0: number, life: number): Ring[] {
  const out: Ring[] = [];
  for (let k = Math.max(0, Math.ceil((t - life) / T)); k * T <= t; k++) out.push({ x: x0 + vsPx * k * T, r: c * (t - k * T) });
  return out;
}
