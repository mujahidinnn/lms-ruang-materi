import { deg, rad } from "./angka";

export const MEDIA = [
  { id: "udara", nama: "Udara", n: 1 },
  { id: "air", nama: "Air", n: 1.33 },
  { id: "kaca", nama: "Kaca", n: 1.5 },
  { id: "berlian", nama: "Berlian", n: 2.42 },
] as const;

export const critical = (n1: number, n2: number) => (n1 > n2 ? deg(Math.asin(n2 / n1)) : null);

// Hukum Snell; theta2 null = pemantulan sempurna.
export function refract(n1: number, n2: number, t1: number) {
  const s = (n1 * Math.sin(rad(t1))) / n2;
  return { sin2: s, theta2: s > 1 ? null : deg(Math.asin(s)) };
}

// Pantulan Fresnel (cahaya tak terpolarisasi), 0..1.
export function reflectance(n1: number, n2: number, t1: number) {
  const { theta2 } = refract(n1, n2, t1);
  if (theta2 === null) return 1;
  const c1 = Math.cos(rad(t1)), c2 = Math.cos(rad(theta2));
  const rs = ((n1 * c1 - n2 * c2) / (n1 * c1 + n2 * c2)) ** 2;
  const rp = ((n1 * c2 - n2 * c1) / (n1 * c2 + n2 * c1)) ** 2;
  return (rs + rp) / 2;
}
