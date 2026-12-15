export const G = 9.8; // m/s²
export const P_ATM = 101325; // Pa
export const DEPTH = 0.3; // kedalaman bejana (m)
export const FLUIDS = [
  { id: "air", name: "Air", rho: 1000 },
  { id: "minyak", name: "Minyak", rho: 800 },
  { id: "laut", name: "Air laut", rho: 1025 },
  { id: "raksa", name: "Raksa", rho: 13600 },
] as const;

export const num = (x: number, d = 2) => x.toFixed(d).replace(".", ",");

export type State = "mengapung" | "melayang" | "tenggelam";
export const sisi = (volCm3: number) => Math.cbrt(volCm3 * 1e-6); // sisi kubus (m)

// Fraksi tercelup pada kesetimbangan: min(1, ρ_benda / ρ_cairan).
export const fraction = (rhoObj: number, rhoFluid: number) => Math.min(1, rhoObj / rhoFluid);
export function state(rhoObj: number, rhoFluid: number): State {
  if (Math.abs(rhoObj - rhoFluid) <= 0.005 * rhoFluid) return "melayang";
  return rhoObj < rhoFluid ? "mengapung" : "tenggelam";
}
export const weight = (rhoObj: number, volM3: number) => rhoObj * volM3 * G;
export const buoyancy = (rhoFluid: number, volSubM3: number) => rhoFluid * G * volSubM3;
export const hydrostatic = (rhoFluid: number, h: number) => rhoFluid * G * h;

// Benda kubus bersisi a. y = kedalaman sisi atas dari permukaan (m, negatif = di atas permukaan), v ke bawah.
export type Body = { y: number; v: number };
export const submerged = (y: number, a: number) => Math.min(a, Math.max(0, y + a)); // tinggi tercelup (m)
const DAMP = 8; // redaman per detik

export function stepBody(b: Body, a: number, rhoObj: number, rhoFluid: number, dt: number): Body {
  const fa = buoyancy(rhoFluid, a * a * submerged(b.y, a));
  const w = weight(rhoObj, a ** 3);
  const m = rhoObj * a ** 3;
  const acc = (w - fa) / m - DAMP * b.v; // + ke bawah
  let v = b.v + acc * dt;
  let y = b.y + v * dt;
  if (y + a > DEPTH) { y = DEPTH - a; v = 0; } // dasar bejana
  return { y, v };
}
