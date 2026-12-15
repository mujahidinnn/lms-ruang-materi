import { num } from "./angka";

export type Topologi = "seri" | "paralel" | "campuran"; // campuran: R1 seri dengan (R2 ∥ R3)

export type Masukan = { V: number; R: [number, number, number]; topo: Topologi; putus: [boolean, boolean, boolean]; saklar: boolean };

export type Hasil = {
  rTotal: number; // Infinity bila terputus
  iTotal: number;
  I: number[]; // arus tiap lampu
  Vk: number[]; // tegangan tiap lampu
  P: number[]; // daya tiap lampu
  pTotal: number;
};

const par = (rs: number[]) => (rs.length ? 1 / rs.reduce((a, r) => a + 1 / r, 0) : Infinity);

export function selesaikan({ V, R, topo, putus, saklar }: Masukan): Hasil {
  const I = [0, 0, 0], Vk = [0, 0, 0];
  let rTotal = Infinity, iTotal = 0;
  if (topo === "seri") {
    if (!putus.some(Boolean)) {
      rTotal = R[0] + R[1] + R[2];
      iTotal = V / rTotal;
      for (let k = 0; k < 3; k++) { I[k] = iTotal; Vk[k] = iTotal * R[k]; }
    } else Vk[putus.indexOf(true)] = V; // seluruh tegangan jatuh pada celah
  } else if (topo === "paralel") {
    const ada = [0, 1, 2].filter((k) => !putus[k]);
    rTotal = par(ada.map((k) => R[k]));
    for (let k = 0; k < 3; k++) { Vk[k] = V; I[k] = putus[k] ? 0 : V / R[k]; }
    iTotal = I[0] + I[1] + I[2];
  } else if (putus[0]) {
    Vk[0] = V;
  } else {
    const cab = [1, 2].filter((k) => !putus[k]);
    const rp = par(cab.map((k) => R[k]));
    rTotal = cab.length ? R[0] + rp : Infinity;
    iTotal = cab.length ? V / rTotal : 0;
    I[0] = iTotal;
    Vk[0] = iTotal * R[0];
    const vp = V - Vk[0]; // tegangan di blok paralel (V penuh bila cabang putus semua)
    for (const k of [1, 2]) { Vk[k] = vp; I[k] = putus[k] ? 0 : vp / R[k]; }
  }
  if (!saklar) { I.fill(0); Vk.fill(0); iTotal = 0; }
  const P = I.map((i, k) => i * Vk[k]);
  return { rTotal, iTotal, I, Vk, P, pTotal: P.reduce((a, b) => a + b, 0) };
}

// Kecerahan 0..1 dari daya (W): 1 W = terang penuh.
export const kecerahan = (p: number) => Math.min(1, Math.sqrt(Math.max(0, p)));

export function satuan(x: number, u: "A" | "V" | "W") {
  const a = Math.abs(x);
  if (a >= 1 || a === 0) return `${num(x, a >= 10 ? 1 : 2)} ${u}`;
  if (a >= 1e-3) return `${num(x * 1e3, 2)} m${u}`;
  return `${num(x * 1e6, 1)} µ${u}`;
}

export const ohm = (r: number) => (Number.isFinite(r) ? `${num(r, r % 1 ? 2 : 0)} Ω` : "∞");
