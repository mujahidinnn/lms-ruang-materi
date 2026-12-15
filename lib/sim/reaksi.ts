import { arDari } from "./kimia-data";

export type Atoms = Record<string, number>;

// Parser rumus kimia dengan kurung bersarang: "Ca3(PO4)2" -> {Ca:3, P:2, O:8}.
export function parseRumus(rumus: string): Atoms {
  let i = 0;
  const angka = () => { const m = /^\d+/.exec(rumus.slice(i)); if (!m) return 1; i += m[0].length; return +m[0]; };
  const grup = (): Atoms => {
    const out: Atoms = {};
    const tambah = (k: string, n: number) => { out[k] = (out[k] ?? 0) + n; };
    while (i < rumus.length && rumus[i] !== ")") {
      if (rumus[i] === "(") {
        i++;
        const dalam = grup();
        if (rumus[i] !== ")") throw new Error(`Kurung tidak seimbang: ${rumus}`);
        i++;
        const k = angka();
        for (const [e, n] of Object.entries(dalam)) tambah(e, n * k);
      } else {
        const m = /^[A-Z][a-z]?/.exec(rumus.slice(i));
        if (!m) throw new Error(`Rumus tidak valid: ${rumus}`);
        i += m[0].length;
        arDari(m[0]); // lempar bila bukan unsur
        tambah(m[0], angka());
      }
    }
    return out;
  };
  const hasil = grup();
  if (i < rumus.length || !Object.keys(hasil).length) throw new Error(`Rumus tidak valid: ${rumus}`);
  return hasil;
}

export const massaRumus = (rumus: string) => Object.entries(parseRumus(rumus)).reduce((s, [k, n]) => s + arDari(k) * n, 0);

// Atom per unsur di satu sisi untuk koefisien tertentu.
export function neraca(sisi: string[], koef: number[]): Atoms {
  const out: Atoms = {};
  sisi.forEach((r, i) => { for (const [e, n] of Object.entries(parseRumus(r))) out[e] = (out[e] ?? 0) + n * (koef[i] ?? 0); });
  return out;
}

export const massaSisi = (sisi: string[], koef: number[]) => sisi.reduce((s, r, i) => s + massaRumus(r) * (koef[i] ?? 0), 0);

export function setara(kiri: string[], kanan: string[], kk: number[], kn: number[]): boolean {
  const a = neraca(kiri, kk), b = neraca(kanan, kn);
  const unsur = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...unsur].every((e) => (a[e] ?? 0) === (b[e] ?? 0)) && [...kk, ...kn].some((x) => x > 0);
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

// Penyetara otomatis: ruang null matriks unsur x senyawa lewat eliminasi Gauss bilangan bulat.
// Mengembalikan koefisien bulat terkecil [...kiri, ...kanan], atau null bila tak ada/ambigu.
export function selesaikan(kiri: string[], kanan: string[]): number[] | null {
  const spesi = [...kiri, ...kanan], m = spesi.length;
  const parsed = spesi.map(parseRumus);
  const unsur = [...new Set(parsed.flatMap((p) => Object.keys(p)))];
  const baris = unsur.map((e) => parsed.map((p, j) => (p[e] ?? 0) * (j < kiri.length ? 1 : -1)));
  const pivot: number[] = []; // kolom pivot per baris
  let r = 0;
  for (let c = 0; c < m && r < baris.length; c++) {
    const p = baris.findIndex((row, i) => i >= r && row[c] !== 0);
    if (p < 0) continue;
    [baris[r], baris[p]] = [baris[p], baris[r]];
    for (let i = 0; i < baris.length; i++) {
      if (i === r || baris[i][c] === 0) continue;
      const f = baris[i][c], g = baris[r][c];
      baris[i] = baris[i].map((v, k) => v * g - baris[r][k] * f);
      const d = baris[i].reduce((a, v) => gcd(a, v), 0) || 1;
      baris[i] = baris[i].map((v) => v / d);
    }
    pivot.push(c);
    r++;
  }
  if (m - pivot.length !== 1) return null;
  const bebas = [...Array(m).keys()].find((c) => !pivot.includes(c))!;
  // x_pivot = -baris[bebas] / baris[pivot] * x_bebas; skala agar semua bulat.
  const pecahan = pivot.map((c, i) => ({ c, n: -baris[i][bebas], d: baris[i][c] }));
  const L = pecahan.reduce((a, f) => lcm(a, Math.abs(f.d / gcd(f.n, f.d))), 1);
  const x = Array(m).fill(0);
  x[bebas] = L;
  for (const f of pecahan) x[f.c] = (f.n * L) / f.d;
  const tanda = x.find((v) => v !== 0)! < 0 ? -1 : 1;
  const hasil = x.map((v) => v * tanda);
  if (hasil.some((v) => v <= 0)) return null;
  const g = hasil.reduce((a, v) => gcd(a, v), 0);
  return hasil.map((v) => v / g);
}

export type Soal = { id: string; kiri: string[]; kanan: string[]; nama: string };
export const SOAL: Soal[] = [
  { id: "air", kiri: ["H2", "O2"], kanan: ["H2O"], nama: "Pembentukan air" },
  { id: "karat", kiri: ["Fe", "O2"], kanan: ["Fe2O3"], nama: "Perkaratan besi" },
  { id: "propana", kiri: ["C3H8", "O2"], kanan: ["CO2", "H2O"], nama: "Pembakaran propana" },
  { id: "amonia", kiri: ["N2", "H2"], kanan: ["NH3"], nama: "Sintesis amonia (Haber)" },
  { id: "metana", kiri: ["CH4", "O2"], kanan: ["CO2", "H2O"], nama: "Pembakaran metana" },
  { id: "aluminium", kiri: ["Al", "HCl"], kanan: ["AlCl3", "H2"], nama: "Aluminium dengan asam klorida" },
  { id: "natrium", kiri: ["Na", "H2O"], kanan: ["NaOH", "H2"], nama: "Natrium dengan air" },
  { id: "kalsium", kiri: ["Ca(OH)2", "H3PO4"], kanan: ["Ca3(PO4)2", "H2O"], nama: "Penetralan kalsium hidroksida" },
  { id: "kalium", kiri: ["KClO3"], kanan: ["KCl", "O2"], nama: "Penguraian kalium klorat" },
  { id: "etana", kiri: ["C2H6", "O2"], kanan: ["CO2", "H2O"], nama: "Pembakaran etana" },
];

export const subskrip = (s: string) => s.replace(/\d+/g, (d) => d.replace(/\d/g, (c) => "₀₁₂₃₄₅₆₇₈₉"[+c]));

// Satu kalimat umpan balik.
export function umpanBalik(s: Soal, kk: number[], kn: number[]): { nada: "info" | "good" | "hot"; teks: string } {
  if (setara(s.kiri, s.kanan, kk, kn)) {
    const sama = selesaikan(s.kiri, s.kanan)?.join() === [...kk, ...kn].join();
    return { nada: "good", teks: sama ? "Setara dengan koefisien terkecil: jumlah atom kiri sama dengan kanan." : "Setara, tetapi koefisien masih bisa disederhanakan (bagi dengan faktor persekutuan)." };
  }
  if ([...kk, ...kn].some((x) => x === 0)) return { nada: "info", teks: "Ada koefisien 0: naikkan dulu supaya semua zat ikut bereaksi." };
  const a = neraca(s.kiri, kk), b = neraca(s.kanan, kn);
  const salah = Object.keys({ ...a, ...b }).filter((e) => (a[e] ?? 0) !== (b[e] ?? 0));
  return { nada: "hot", teks: `Belum setara: atom ${salah.join(", ")} berbeda antara kiri dan kanan.` };
}
