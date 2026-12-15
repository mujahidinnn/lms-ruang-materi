// Fluida ideal (air): kontinuitas A1v1 = A2v2 dan Bernoulli P + ½ρv² + ρgh = konstan.
export const RHO = 1000; // kg/m³
export const GRAV = 9.8; // m/s²

export const area = (dCm: number) => (Math.PI * (dCm / 100) ** 2) / 4; // m²

export interface PipeIn {
  d1: number; // cm
  d2: number; // cm
  dh: number; // m, titik 2 lebih tinggi dari titik 1
  p1: number; // kPa (mutlak)
  v1: number; // m/s
}

export function pipe({ d1, d2, dh, p1, v1 }: PipeIn) {
  const a1 = area(d1), a2 = area(d2);
  const q = a1 * v1;
  const v2 = q / a2;
  const p1Pa = p1 * 1000;
  const p2 = p1Pa + 0.5 * RHO * (v1 * v1 - v2 * v2) - RHO * GRAV * dh;
  // Konstanta Bernoulli di titik 1 (h1 = 0) dan di titik 2 harus sama.
  const k1 = p1Pa + 0.5 * RHO * v1 * v1;
  const k2 = p2 + 0.5 * RHO * v2 * v2 + RHO * GRAV * dh;
  // Selisih tinggi kolom manometer: (P1 - P2) / ρg.
  const dHead = (p1Pa - p2) / (RHO * GRAV);
  return { a1, a2, q, v2, p1: p1Pa, p2, k1, k2, dHead, cavitation: p2 <= 0 };
}

// Tangki bocor (Torricelli): v = √(2gh); lubang kecil dibanding permukaan tangki.
export const torricelli = (h: number) => Math.sqrt(2 * GRAV * h);
export const tankFlow = (h: number, dCm: number) => area(dCm) * torricelli(h); // m³/s
// Jangkauan mendatar pancaran dari lubang setinggi y di atas tanah: x = 2√(h·y).
export const jet = (h: number, y: number) => 2 * Math.sqrt(h * y);
