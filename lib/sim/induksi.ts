// Induksi Faraday. Satuan SI: m, T, Wb, V.
export const JARI = 0.04; // m, jari-jari kumparan
export const PHI0 = 2e-3; // Wb, fluks maksimum magnet (kekuatan 1×) saat di pusat kumparan
export const LUAS = 0.02; // m², luas kumparan pada mode putar
export const B_SERAGAM = 0.1; // T per satuan kekuatan (mode putar)
export const X_MAKS = 0.2; // m, jangkauan magnet

// Fluks lewat kumparan dari magnet batang (dipol) pada sumbu: ∝ (a²/(x²+a²))^1.5.
export const fluksMagnet = (x: number, kuat: number) => kuat * PHI0 * (JARI * JARI / (x * x + JARI * JARI)) ** 1.5;
// Kumparan diputar dalam medan seragam: Φ = B A cos θ.
export const fluksPutar = (theta: number, kuat: number) => kuat * B_SERAGAM * LUAS * Math.cos(theta);

// ε = −N ΔΦ/Δt (Faraday + Lenz).
export const ggl = (N: number, dPhi: number, dt: number) => -N * (dPhi / dt);

export type Arah = "naik" | "turun" | "diam";
// Fluks naik / turun / diam menurut ε (ambang dalam volt).
export const arahFluks = (eps: number, ambang = 0.005): Arah => (Math.abs(eps) < ambang ? "diam" : eps < 0 ? "naik" : "turun");

// Pelacak orde-satu: posisi aktual mengejar target (geser dengan tangan jadi halus).
export const kejar = (x: number, target: number, dt: number, tau = 0.08) => x + (target - x) * (1 - Math.exp(-dt / tau));

// Jarum galvanometer -1..1 dari ε (saturasi lembut).
export const jarum = (eps: number, skala = 2) => Math.tanh(eps / skala);

export function fmtV(v: number) {
  const a = Math.abs(v);
  const s = a >= 1 || a === 0 ? v.toFixed(2) : (v * 1e3).toFixed(a >= 0.01 ? 0 : 1);
  return `${(Number(s) === 0 ? "0" : s).replace(".", ",").replace("-", "−")} ${a >= 1 || a === 0 ? "V" : "mV"}`;
}
