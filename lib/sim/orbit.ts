// Orbit gravitasi 2D: satu benda pusat tetap, satu satelit (massa kecil).
export const G = 6.674e-11;

export type Keadaan = { x: number; y: number; vx: number; vy: number };

export type Sistem = {
  id: "bumi" | "matahari";
  nama: string;
  pusat: string;
  satelit: string;
  M: number; // kg
  m: number; // kg
  radius: number; // m, radius benda pusat
  unit: number; // m per satuan slider
  satuan: string;
  rMin: number;
  rMax: number;
  rStep: number;
  rDef: number;
};

export const SISTEM: Sistem[] = [
  { id: "bumi", nama: "Bumi–satelit", pusat: "Bumi", satelit: "satelit", M: 5.972e24, m: 500, radius: 6.371e6, unit: 1e3, satuan: "km", rMin: 6800, rMax: 42000, rStep: 100, rDef: 7000 },
  { id: "matahari", nama: "Matahari–planet", pusat: "Matahari", satelit: "planet", M: 1.989e30, m: 5.972e24, radius: 6.957e8, unit: 1e9, satuan: "juta km", rMin: 60, rMax: 300, rStep: 5, rDef: 150 },
];

export const gaya = (M: number, m: number, r: number) => (G * M * m) / (r * r);
export const vLingkaran = (GM: number, r: number) => Math.sqrt(GM / r);
export const vLepas = (GM: number, r: number) => Math.SQRT2 * vLingkaran(GM, r);
export const periodeLingkaran = (GM: number, r: number) => 2 * Math.PI * Math.sqrt((r * r * r) / GM);

export const awal = (GM: number, r: number, faktor: number): Keadaan => ({ x: r, y: 0, vx: 0, vy: faktor * vLingkaran(GM, r) });

const acc = (GM: number, x: number, y: number) => {
  const r = Math.hypot(x, y);
  const k = -GM / (r * r * r);
  return [k * x, k * y] as const;
};

// Leapfrog kick-drift-kick (simplektik: energi tidak melayang).
export function langkah(s: Keadaan, GM: number, dt: number): Keadaan {
  let [ax, ay] = acc(GM, s.x, s.y);
  const vx = s.vx + 0.5 * dt * ax, vy = s.vy + 0.5 * dt * ay;
  const x = s.x + dt * vx, y = s.y + dt * vy;
  [ax, ay] = acc(GM, x, y);
  return { x, y, vx: vx + 0.5 * dt * ax, vy: vy + 0.5 * dt * ay };
}

export const jarak = (s: Keadaan) => Math.hypot(s.x, s.y);
export const laju = (s: Keadaan) => Math.hypot(s.vx, s.vy);
export const energiSpesifik = (s: Keadaan, GM: number) => 0.5 * (s.vx * s.vx + s.vy * s.vy) - GM / jarak(s);
export const momentumSudut = (s: Keadaan) => s.x * s.vy - s.y * s.vx;

export type Jenis = "lingkaran" | "elips" | "lepas";

export function elemen(s: Keadaan, GM: number) {
  const eps = energiSpesifik(s, GM), h = momentumSudut(s);
  const e = Math.sqrt(Math.max(0, 1 + (2 * eps * h * h) / (GM * GM)));
  const jenis: Jenis = eps >= 0 ? "lepas" : e < 0.02 ? "lingkaran" : "elips";
  const a = eps < 0 ? -GM / (2 * eps) : Infinity;
  return { e, jenis, a, periode: eps < 0 ? 2 * Math.PI * Math.sqrt((a * a * a) / GM) : Infinity, apo: eps < 0 ? a * (1 + e) : Infinity };
}

// Luas sapuan dari pusat (0,0) sepanjang poligon titik-titik lintasan.
export function luasSapuan(p: { x: number; y: number }[]) {
  let a = 0;
  for (let i = 0; i + 1 < p.length; i++) a += p[i].x * p[i + 1].y - p[i + 1].x * p[i].y;
  return Math.abs(a) / 2;
}

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
// 4067 -> "4,07 × 10³"
export function ilmiah(x: number, d = 2) {
  if (x === 0) return "0";
  let e = Math.floor(Math.log10(Math.abs(x)));
  let m = x / 10 ** e;
  if (Math.abs(+m.toFixed(d)) >= 10) { m /= 10; e += 1; }
  const sup = String(Math.abs(e)).replace(/\d/g, (c) => SUP[+c]);
  return `${m.toFixed(d).replace(".", ",")} × 10${e < 0 ? "⁻" : ""}${sup}`;
}
