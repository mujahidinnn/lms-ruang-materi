import { arDari } from "./kimia-data";
import { subskrip } from "./molekul";

export type Jenis = "alkana" | "alkena" | "alkuna";
export const JENIS: Jenis[] = ["alkana", "alkena", "alkuna"];
export const MAKS_C = 8;
export const AWALAN = ["", "met", "et", "prop", "but", "pent", "heks", "hept", "okt"];
const AKHIRAN: Record<Jenis, string> = { alkana: "ana", alkena: "ena", alkuna: "una" };
export const minC = (j: Jenis) => (j === "alkana" ? 1 : 2);

export type Struktur = {
  jenis: Jenis; n: number;
  ikatan: number[]; // orde ikatan antar karbon rantai utama (panjang m-1)
  cabang: number[]; // jumlah gugus metil pada tiap karbon rantai utama (panjang m)
};
export type Varian = { nama: string; trivial?: string; struktur: Struktur };

export const hidrogen = (j: Jenis, n: number) => (j === "alkana" ? 2 * n + 2 : j === "alkena" ? 2 * n : 2 * n - 2);
export const rumusMolekul = (j: Jenis, n: number) => `C${n > 1 ? n : ""}H${hidrogen(j, n)}`;
export const mr = (j: Jenis, n: number) => n * arDari("C") + hidrogen(j, n) * arDari("H");
export const RUMUS_UMUM: Record<Jenis, { teks: string; hitung: (n: number) => string }> = {
  alkana: { teks: "CₙH₂ₙ₊₂", hitung: (n) => `2(${n}) + 2 = ${2 * n + 2}` },
  alkena: { teks: "CₙH₂ₙ", hitung: (n) => `2(${n}) = ${2 * n}` },
  alkuna: { teks: "CₙH₂ₙ₋₂", hitung: (n) => `2(${n}) − 2 = ${2 * n - 2}` },
};

const lurus = (j: Jenis, n: number, p = 0): Struktur => ({
  jenis: j, n, ikatan: Array.from({ length: Math.max(0, n - 1) }, (_, i) => (i + 1 === p ? (j === "alkena" ? 2 : 3) : 1)), cabang: Array(n).fill(0),
});
const cab = (n: number, banyak: 1 | 2, k: number): Struktur => {
  const m = n - banyak;
  return { jenis: "alkana", n, ikatan: Array(m - 1).fill(1), cabang: Array.from({ length: m }, (_, i) => (i + 1 === k ? banyak : 0)) };
};

// Nama IUPAC dari struktur (penomoran terendah untuk ikatan rangkap dan cabang).
export function nama(s: Struktur): string {
  const m = s.cabang.length, batang = AWALAN[m] + AKHIRAN[s.jenis];
  if (s.jenis === "alkana") {
    const k = s.cabang.findIndex((c) => c > 0);
    if (k < 0) return batang;
    const lok = Math.min(k + 1, m - k), c = s.cabang[k];
    return `${Array(c).fill(lok).join(",")}-${c === 2 ? "di" : ""}metil${batang}`;
  }
  const p = s.ikatan.findIndex((o) => o > 1) + 1;
  const lok = Math.min(p, m - p);
  return m >= 4 ? `${lok}-${batang}` : batang;
}

// Semua struktur yang didukung untuk jenis dan jumlah C: lurus, posisi ikatan rangkap, atau cabang metil (alkana).
export function varian(j: Jenis, n: number): Varian[] {
  const buat = (s: Struktur, trivial?: string): Varian => ({ nama: nama(s), trivial, struktur: s });
  if (j !== "alkana") return Array.from({ length: n >= 4 ? Math.floor(n / 2) : 1 }, (_, i) => buat(lurus(j, n, i + 1)));
  const hasil = [buat(lurus(j, n), n >= 4 ? "n-" + AWALAN[n] + "ana" : undefined)];
  const batas = (m: number) => Math.floor((m + 1) / 2);
  for (let k = 2; k <= batas(n - 1); k++) hasil.push(buat(cab(n, 1, k), n === 4 ? "isobutana" : n === 5 ? "isopentana" : undefined));
  for (let k = 2; n - 2 >= 3 && k <= batas(n - 2); k++) hasil.push(buat(cab(n, 2, k), n === 5 ? "neopentana" : undefined));
  return hasil;
}

// Jumlah H pada tiap karbon rantai utama.
export const hPerKarbon = (s: Struktur) => s.cabang.map((c, i) => 4 - (s.ikatan[i - 1] ?? 0) - (s.ikatan[i] ?? 0) - c);
export const totalH = (s: Struktur) => hPerKarbon(s).reduce((a, h) => a + h, 0) + 3 * s.cabang.reduce((a, c) => a + c, 0);

const SIMBOL: Record<number, string> = { 1: "–", 2: "=", 3: "≡" };
export function kondensasi(s: Struktur): string {
  const h = hPerKarbon(s);
  return s.cabang.map((c, i) => {
    const dasar = h[i] === 0 ? "C" : h[i] === 1 ? "CH" : subskrip(`CH${h[i]}`);
    const cab = c === 0 ? "" : c === 1 ? "(CH₃)" : "(CH₃)₂";
    return dasar + cab + (i < s.ikatan.length ? SIMBOL[s.ikatan[i]] : "");
  }).join("");
}

export type GugusFungsi = { id: string; nama: string; gugus: string; umum: string; contoh: string; trivial?: string; rumus: string; kondensasi: string; tata: string; isomer?: string };
export const GUGUS: GugusFungsi[] = [
  { id: "alkohol", nama: "Alkohol", gugus: "–OH (hidroksil)", umum: "R–OH", contoh: "Etanol", rumus: "C2H6O", kondensasi: "CH₃–CH₂–OH", tata: "alkana, akhiran -a diganti -ol", isomer: "Berisomer fungsi dengan eter: C₂H₆O juga bisa berupa CH₃–O–CH₃." },
  { id: "aldehida", nama: "Aldehida", gugus: "–CHO (karbonil di ujung rantai)", umum: "R–CHO", contoh: "Propanal", rumus: "C3H6O", kondensasi: "CH₃–CH₂–CHO", tata: "alkana, akhiran -a diganti -al", isomer: "Berisomer fungsi dengan keton: C₃H₆O juga bisa berupa propanon." },
  { id: "keton", nama: "Keton", gugus: "–CO– (karbonil di tengah rantai)", umum: "R–CO–R'", contoh: "Propanon", trivial: "aseton", rumus: "C3H6O", kondensasi: "CH₃–CO–CH₃", tata: "alkana, akhiran -a diganti -on", isomer: "Berisomer fungsi dengan aldehida: propanal (CH₃–CH₂–CHO)." },
  { id: "asam", nama: "Asam karboksilat", gugus: "–COOH (karboksil)", umum: "R–COOH", contoh: "Asam etanoat", trivial: "asam asetat", rumus: "C2H4O2", kondensasi: "CH₃–COOH", tata: "asam + alkana, akhiran -a diganti -oat", isomer: "Asam karboksilat berisomer fungsi dengan ester (misalnya C₃H₆O₂: asam propanoat dan metil etanoat)." },
  { id: "eter", nama: "Eter", gugus: "–O– (oksi di antara dua alkil)", umum: "R–O–R'", contoh: "Metoksimetana", trivial: "dimetil eter", rumus: "C2H6O", kondensasi: "CH₃–O–CH₃", tata: "alkoksi + alkana", isomer: "Berisomer fungsi dengan alkohol: etanol (CH₃–CH₂–OH)." },
  { id: "ester", nama: "Ester", gugus: "–COO– (karboksilat terikat alkil)", umum: "R–COO–R'", contoh: "Metil etanoat", rumus: "C3H6O2", kondensasi: "CH₃–COO–CH₃", tata: "alkil + alkanoat", isomer: "Berisomer fungsi dengan asam karboksilat: asam propanoat (CH₃–CH₂–COOH)." },
  { id: "amina", nama: "Amina", gugus: "–NH₂ (amino)", umum: "R–NH₂", contoh: "Metanamina", trivial: "metilamina", rumus: "CH5N", kondensasi: "CH₃–NH₂", tata: "alkana + amina (akhiran -a diganti -amina)" },
];
