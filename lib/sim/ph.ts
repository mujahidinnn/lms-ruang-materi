// Skala pH pada 25 °C: pH + pOH = 14, Kw = 1e-14.
export const KW = 1e-14;
export type Sampel = { id: string; nama: string; ph: number };
export const SAMPEL: Sampel[] = [
  { id: "hcl", nama: "HCl 1 M", ph: 0 },
  { id: "lemon", nama: "Jus lemon", ph: 2 },
  { id: "kopi", nama: "Kopi", ph: 5 },
  { id: "hujan", nama: "Air hujan", ph: 5.6 },
  { id: "air", nama: "Air murni", ph: 7 },
  { id: "darah", nama: "Darah", ph: 7.4 },
  { id: "sabun", nama: "Sabun", ph: 10 },
  { id: "pemutih", nama: "Pemutih", ph: 12.5 },
  { id: "naoh", nama: "NaOH 1 M", ph: 14 },
];

export const poh = (ph: number) => 14 - ph;
export const hidronium = (ph: number) => 10 ** -ph;
export const hidroksida = (ph: number) => 10 ** -poh(ph);
export const sifat = (ph: number) => (Math.abs(ph - 7) < 0.05 ? "netral" : ph < 7 ? "asam" : "basa");

// Lakmus: merah di bawah 4,5, biru di atas 8,3, ungu di antaranya.
export const lakmus = (ph: number) => (ph < 4.5 ? "merah" : ph > 8.3 ? "biru" : "ungu");

// Indikator universal: warna dari merah (pH 0) sampai ungu (pH 14), interpolasi antar jangkar.
const ANCHOR: [number, number, number][] = [
  [225, 29, 46], [240, 78, 35], [247, 147, 30], [250, 204, 21], [190, 215, 60],
  [80, 180, 80], [30, 165, 150], [40, 120, 200], [70, 80, 190], [120, 60, 170], [150, 50, 160],
];
export function warnaUniversal(ph: number): string {
  const p = Math.min(14, Math.max(0, ph));
  // jangkar tiap 1,4 pH
  const x = (p / 14) * (ANCHOR.length - 1);
  const i = Math.min(ANCHOR.length - 2, Math.floor(x));
  const s = x - i;
  return `rgb(${ANCHOR[i].map((c, k) => Math.round(c + (ANCHOR[i + 1][k] - c) * s)).join(",")})`;
}

// Pengenceran n kali sepuluh dari asam/basa kuat monoprotik c0 (M). Eksak: memperhitungkan autoionisasi air.
export function encer(c0: number, n: number, jenis: "asam" | "basa") {
  const c = c0 / 10 ** n;
  const x = (c + Math.sqrt(c * c + 4 * KW)) / 2; // [H+] (asam) atau [OH-] (basa)
  const p = -Math.log10(x);
  const naif = -Math.log10(c);
  return { c, ph: jenis === "asam" ? p : 14 - p, naif: jenis === "asam" ? naif : 14 - naif };
}
