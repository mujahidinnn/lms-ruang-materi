// Rangkaian RC seri: V_C(t) = V_tujuan + (V_awal − V_tujuan)·e^(−t/τ), τ = RC.
export const tau = (r: number, c: number) => r * c;
export const vAt = (v0: number, target: number, t: number, tauS: number) => target + (v0 - target) * Math.exp(-t / tauS);
// Arus (A): positif saat mengisi, negatif saat mengosongkan.
export const current = (vc: number, target: number, r: number) => (target - vc) / r;
export const energy = (c: number, v: number) => 0.5 * c * v * v;
