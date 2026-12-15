// Kalorimetri (asas Black) dan kurva pemanasan air.
export const C_AIR = 4186; // J/kg·K
export const C_ES = 2100; // J/kg·K (≈2108)
export const C_UAP = 2010; // J/kg·K
export const L_LEBUR = 334e3; // J/kg
export const L_UAP = 2260e3; // J/kg

export const LOGAM = [
  { id: "aluminium", nama: "Aluminium", c: 900 },
  { id: "tembaga", nama: "Tembaga", c: 385 },
  { id: "besi", nama: "Besi", c: 449 },
] as const;

/** Q = m c ΔT (J). */
export const kalor = (m: number, c: number, dT: number) => m * c * dT;
/** Suhu campuran T = Σ m c T / Σ m c. */
export const suhuCampuran = (a: { m: number; c: number; T: number }, b: { m: number; c: number; T: number }) =>
  (a.m * a.c * a.T + b.m * b.c * b.T) / (a.m * a.c + b.m * b.c);

export const TAU = 20; // detik simulasi: konstanta waktu peluruhan beda suhu
/** Suhu benda panas (logam) dan air pada waktu t, menuju suhu campuran secara eksponensial. */
export function suhuWaktu(a: { m: number; c: number; T: number }, b: { m: number; c: number; T: number }, t: number) {
  const ca = a.m * a.c, cb = b.m * b.c, tf = suhuCampuran(a, b);
  const d = (a.T - b.T) * Math.exp(-t / TAU);
  return { a: tf + (cb * d) / (ca + cb), b: tf - (ca * d) / (ca + cb), tf };
}

export type Fase = "es" | "melebur" | "air" | "mendidih" | "uap";
/** Suhu dan fase massa m (kg) yang mulai dari T0 ≤ 0 °C (es) setelah menerima kalor q (J). */
export function pemanasan(m: number, T0: number, q: number): { T: number; fase: Fase } {
  const q1 = m * C_ES * -T0;
  if (q < q1) return { T: T0 + q / (m * C_ES), fase: "es" };
  q -= q1;
  if (q < m * L_LEBUR) return { T: 0, fase: "melebur" };
  q -= m * L_LEBUR;
  const q3 = m * C_AIR * 100;
  if (q < q3) return { T: q / (m * C_AIR), fase: "air" };
  q -= q3;
  if (q < m * L_UAP) return { T: 100, fase: "mendidih" };
  q -= m * L_UAP;
  return { T: 100 + q / (m * C_UAP), fase: "uap" };
}
/** Kalor total sampai uap mencapai suhu akhir Tmax (°C). */
export const kalorTotal = (m: number, T0: number, Tmax: number) =>
  m * (C_ES * -T0 + L_LEBUR + C_AIR * 100 + L_UAP + C_UAP * (Tmax - 100));
