// Sel volta: potensial reduksi standar (V, 25 °C, 1 M) dan persamaan Nernst.
export type Elektroda = { id: string; logam: string; ion: string; muatan: number; E0: number; warna: string };
export const ELEKTRODA: Elektroda[] = [
  { id: "Zn", logam: "Zn", ion: "Zn²⁺", muatan: 2, E0: -0.76, warna: "#9aa3ad" },
  { id: "Cu", logam: "Cu", ion: "Cu²⁺", muatan: 2, E0: 0.34, warna: "#c8744a" },
  { id: "Ag", logam: "Ag", ion: "Ag⁺", muatan: 1, E0: 0.8, warna: "#d9dde2" },
  { id: "Fe", logam: "Fe", ion: "Fe²⁺", muatan: 2, E0: -0.44, warna: "#7d7f86" },
  { id: "Mg", logam: "Mg", ion: "Mg²⁺", muatan: 2, E0: -2.37, warna: "#c9ccd1" },
  { id: "Pb", logam: "Pb", ion: "Pb²⁺", muatan: 2, E0: -0.13, warna: "#6c7078" },
  { id: "Al", logam: "Al", ion: "Al³⁺", muatan: 3, E0: -1.66, warna: "#b9bec6" },
  { id: "Ni", logam: "Ni", ion: "Ni²⁺", muatan: 2, E0: -0.25, warna: "#a8b0b8" },
];
export const elektroda = (id: string) => ELEKTRODA.find((e) => e.id === id)!;

export const NERNST = 0.0592; // RT ln10 / F pada 25 °C (V)
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const koef = (n: number) => (n === 1 ? "" : `${n} `);
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const ion = (e: Elektroda, k: number) => `${koef(k)}${e.ion}`.trim();

export type Sel = {
  anoda: Elektroda; katoda: Elektroda; E0: number; n: number; ka: number; kk: number;
  Q: number; E: number; // E memakai konsentrasi yang diberikan (Nernst)
  notasi: string; setengahAnoda: string; setengahKatoda: string; total: string;
};
// Elektroda ber-E° lebih rendah menjadi anoda. Konsentrasi ion dalam mol/L (default 1).
export function sel(idA: string, idB: string, konsA = 1, konsB = 1): Sel | null {
  if (idA === idB) return null;
  const a = elektroda(idA), b = elektroda(idB);
  const [anoda, katoda, ca, cc] = a.E0 < b.E0 ? [a, b, konsA, konsB] : [b, a, konsB, konsA];
  const n = (anoda.muatan * katoda.muatan) / gcd(anoda.muatan, katoda.muatan);
  const ka = n / anoda.muatan, kk = n / katoda.muatan;
  const E0 = katoda.E0 - anoda.E0;
  const Q = ca ** ka / cc ** kk;
  const E = E0 - (NERNST / n) * Math.log10(Q);
  return {
    anoda, katoda, E0, n, ka, kk, Q, E,
    notasi: `${anoda.logam} | ${anoda.ion} || ${katoda.ion} | ${katoda.logam}`,
    setengahAnoda: `${koef(ka)}${anoda.logam} → ${ion(anoda, ka)} + ${koef(n)}e⁻`,
    setengahKatoda: `${ion(katoda, kk)} + ${koef(n)}e⁻ → ${koef(kk)}${katoda.logam}`,
    total: `${koef(ka)}${anoda.logam} + ${ion(katoda, kk)} → ${ion(anoda, ka)} + ${koef(kk)}${katoda.logam}`,
  };
}
export const pangkatQ = (k: number) => (k === 1 ? "" : String(k).replace(/\d/g, (d) => SUP[+d]));
