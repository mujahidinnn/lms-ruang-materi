// Titrasi asam (HCl kuat atau CH3COOH lemah) dengan NaOH kuat. Konsentrasi mol/L, volume mL.
export const KW = 1e-14;
export const KA_ASETAT = 1.8e-5;
export type Asam = "kuat" | "lemah";
export type Titrasi = { asam: Asam; ca: number; va: number; cb: number };

export const ve = (t: Titrasi) => (t.ca * t.va) / t.cb;

// pH eksak lewat neraca muatan [H+] + [Na+] = [OH-] + [A-]; f naik monoton terhadap [H+], jadi bisection pada log10.
export function ph(t: Titrasi, vb: number): number {
  const v = t.va + vb;
  const ct = (t.ca * t.va) / v;
  const na = (t.cb * vb) / v;
  const ka = t.asam === "kuat" ? Infinity : KA_ASETAT;
  const f = (h: number) => h + na - KW / h - (ka === Infinity ? ct : (ct * ka) / (ka + h));
  let lo = -16, hi = 1; // log10 [H+]
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (f(10 ** mid) > 0) hi = mid; else lo = mid;
  }
  return -(lo + hi) / 2;
}

export type Fase = "awal" | "sebelum" | "ekuivalen" | "sesudah";
export function fase(t: Titrasi, vb: number): Fase {
  const e = ve(t);
  if (vb <= 0) return "awal";
  if (Math.abs(vb - e) < 1e-6 * Math.max(1, e)) return "ekuivalen";
  return vb < e ? "sebelum" : "sesudah";
}

export type Indikator = { id: string; nama: string; lo: number; hi: number; asam: string; basa: string };
export const INDIKATOR: Indikator[] = [
  { id: "mo", nama: "Metil jingga", lo: 3.1, hi: 4.4, asam: "#ff5a4a", basa: "#ffd23f" },
  { id: "btb", nama: "BTB", lo: 6.0, hi: 7.6, asam: "#ffd23f", basa: "#3b82f6" },
  { id: "pp", nama: "Fenolftalein", lo: 8.2, hi: 10.0, asam: "#e8efd6", basa: "#ec4899" },
];

// Cocok bila trayek indikator berada di dalam lonjakan pH sekitar titik ekuivalen (±0,1 mL, toleransi 0,7 pH).
export function cocok(t: Titrasi, ind: Indikator): boolean {
  const e = ve(t);
  return ind.lo >= ph(t, e - 0.1) - 0.7 && ind.hi <= ph(t, e + 0.1) + 0.7;
}

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function warna(ind: Indikator, p: number): string {
  const s = Math.min(1, Math.max(0, (p - ind.lo) / (ind.hi - ind.lo)));
  const a = hex(ind.asam), b = hex(ind.basa);
  return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * s)).join(",")})`;
}

// Titik kurva untuk grafik.
export function kurva(t: Titrasi, vmax: number, n = 120): [number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => [(vmax * i) / n, ph(t, (vmax * i) / n)]);
}
