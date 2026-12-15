export type Jenis = "lensa-cembung" | "lensa-cekung" | "cermin-cekung" | "cermin-cembung";
export const JENIS: { id: Jenis; nama: string }[] = [
  { id: "lensa-cembung", nama: "Lensa cembung" },
  { id: "lensa-cekung", nama: "Lensa cekung" },
  { id: "cermin-cekung", nama: "Cermin cekung" },
  { id: "cermin-cembung", nama: "Cermin cembung" },
];
export const isMirror = (j: Jenis) => j.startsWith("cermin");
// Fokus bertanda: positif = konvergen (lensa cembung, cermin cekung).
export const signedF = (j: Jenis, fAbs: number) => (j === "lensa-cembung" || j === "cermin-cekung" ? fAbs : -fAbs);

export type Bayangan = { inf: true } | { inf: false; sp: number; m: number; nyata: boolean; tegak: boolean; ukuran: "diperbesar" | "diperkecil" | "sama besar" };

// 1/f = 1/s + 1/s'; s' > 0 nyata. Berlaku untuk lensa tipis dan cermin.
export function bayangan(f: number, s: number): Bayangan {
  if (Math.abs(s - f) < 1e-9) return { inf: true };
  const sp = (s * f) / (s - f);
  const m = -sp / s;
  const a = Math.abs(m);
  return { inf: false, sp, m, nyata: sp > 0, tegak: m > 0, ukuran: Math.abs(a - 1) < 0.005 ? "sama besar" : a > 1 ? "diperbesar" : "diperkecil" };
}

export type Sinar = { tip: [number, number]; p: [number, number]; out: [number, number] };
// Sumbu x: elemen di x = 0, benda di x = -s (tinggi h). Arah `out` setelah elemen (lensa: ke kanan, cermin: ke kiri).
export function sinar(j: Jenis, f: number, s: number, h: number): Sinar[] {
  const tip: [number, number] = [-s, h];
  const m = isMirror(j);
  const k = m ? -1 : 1;
  const sg = Math.sign(f);
  const r: Sinar[] = [
    { tip, p: [0, h], out: [k * Math.abs(f), -h * sg] }, // sejajar sumbu -> lewat/ seolah dari F
    { tip, p: [0, 0], out: [k * s, -h] }, // lewat pusat/ puncak
  ];
  if (Math.abs(s - f) > 1e-9) r.push({ tip, p: [0, (-h * f) / (s - f)], out: [k, 0] }); // lewat F -> sejajar sumbu
  return r;
}
