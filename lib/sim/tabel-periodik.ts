import { KATEGORI, UNSUR, type Kategori, type Unsur, type Wujud } from "./kimia-data";

// ---- Konfigurasi elektron (Aufbau + pengecualian) ----
export type Subkulit = { n: number; l: "s" | "p" | "d" | "f"; e: number };
const URUTAN: [number, "s" | "p" | "d" | "f"][] = [
  [1, "s"], [2, "s"], [2, "p"], [3, "s"], [3, "p"], [4, "s"], [3, "d"], [4, "p"], [5, "s"], [4, "d"], [5, "p"],
  [6, "s"], [4, "f"], [5, "d"], [6, "p"], [7, "s"], [5, "f"], [6, "d"], [7, "p"],
];
const KAP = { s: 2, p: 6, d: 10, f: 14 };
// Pengecualian: subkulit yang isinya menggantikan hasil Aufbau.
const PENGECUALIAN: Record<number, string> = {
  24: "4s1 3d5", 29: "4s1 3d10", 41: "5s1 4d4", 42: "5s1 4d5", 44: "5s1 4d7", 45: "5s1 4d8", 46: "5s0 4d10", 47: "5s1 4d10",
  57: "4f0 5d1", 58: "4f1 5d1", 64: "4f7 5d1", 78: "6s1 5d9", 79: "6s1 5d10",
  89: "5f0 6d1", 90: "5f0 6d2", 91: "5f2 6d1", 92: "5f3 6d1", 93: "5f4 6d1", 96: "5f7 6d1", 103: "5f14 6d0 7p1",
};

// Isi subkulit untuk e elektron (urutan Aufbau; subkulit kosong tetap ada, isinya 0).
export function konfigurasi(e: number): Subkulit[] {
  let sisa = Math.max(0, Math.min(118, Math.round(e)));
  const hasil = URUTAN.map(([n, l]) => { const isi = Math.min(sisa, KAP[l]); sisa -= isi; return { n, l, e: isi }; });
  for (const t of (PENGECUALIAN[e] ?? "").split(" ").filter(Boolean)) {
    const s = hasil.find((x) => x.n === +t[0] && x.l === t[1])!;
    s.e = +t.slice(2);
  }
  return hasil;
}

const GAS_MULIA_Z = [2, 10, 18, 36, 54, 86];
const GAS_MULIA_S = ["He", "Ne", "Ar", "Kr", "Xe", "Rn"];

// "[Ar] 4s2 3d6" atau tanpa inti: "1s2 2s2 2p6 ...".
export function konfigurasiTeks(e: number, inti = true): string {
  const k = konfigurasi(e);
  let mulai = 0, label = "";
  if (inti) {
    const i = GAS_MULIA_Z.reduce((a, z, j) => (z < e ? j : a), -1);
    if (i >= 0) {
      label = `[${GAS_MULIA_S[i]}] `;
      let s = 0;
      while (s < GAS_MULIA_Z[i]) s += KAP[k[mulai++].l];
    }
  }
  return label + k.slice(mulai).filter((x) => x.e > 0).map((x) => `${x.n}${x.l}${x.e}`).join(" ");
}

// Elektron per kulit (n = 1, 2, ...) untuk e elektron: dasar model Bohr.
export function elektronPerKulit(e: number): number[] {
  const out: number[] = [];
  for (const s of konfigurasi(e)) if (s.e > 0) out[s.n - 1] = (out[s.n - 1] ?? 0) + s.e;
  return Array.from(out, (x) => x ?? 0);
}

// Elektron di kulit terluar yang terisi (elektron valensi untuk golongan utama).
export const elektronValensi = (e: number) => elektronPerKulit(e).at(-1) ?? 0;

// ---- Tata letak ----
export type Sel = { baris: number; kolom: number };
export function selDari(u: Unsur): Sel {
  if (u.golongan !== null) return { baris: u.periode, kolom: u.golongan };
  return { baris: u.periode === 6 ? 9 : 10, kolom: 3 + (u.z - (u.periode === 6 ? 57 : 89)) };
}

// ---- Warna & filter ----
export const WARNA: Record<Kategori, string> = {
  alkali: "#ff8f6b", "alkali-tanah": "#ffc15e", transisi: "#7cc4ff", "logam-lain": "#b8c4d6", metaloid: "#6fe0b0",
  nonlogam: "#b5d36f", halogen: "#f3e46a", "gas-mulia": "#d9a3ff", lantanida: "#ff9ec7", aktinida: "#8d8dff",
};
export const labelKategori = (k: Kategori) => KATEGORI.find((x) => x.id === k)!.label;

export type Filter = { kategori: Kategori | null; wujud: Wujud | null; q: string };
const norm = (s: string) => s.trim().toLowerCase();

export function cocok(u: Unsur, f: Filter): boolean {
  if (f.kategori && u.kategori !== f.kategori) return false;
  if (f.wujud && u.wujud !== f.wujud) return false;
  const q = norm(f.q);
  if (q && !(norm(u.simbol) === q || norm(u.nama).includes(q) || String(u.z) === q)) return false;
  return true;
}
export const hitung = (f: Filter) => UNSUR.filter((u) => cocok(u, f)).length;

// ---- Kegunaan (satu kalimat) ----
const GUNA: Record<string, string> = {
  H: "Bahan bakar roket dan bahan pembuat amonia untuk pupuk.", He: "Mengisi balon udara dan mendinginkan magnet pada alat MRI.",
  Li: "Bahan baterai isi ulang pada ponsel dan kendaraan listrik.", Be: "Paduan ringan dan kaku untuk pesawat dan satelit.",
  B: "Bahan kaca tahan panas (borosilikat) dan boraks.", C: "Dasar semua senyawa organik; bentuknya berupa grafit dan intan.",
  N: "Pembuat pupuk dan pengawet makanan dalam kemasan.", O: "Diperlukan untuk bernapas dan pembakaran.",
  F: "Ditambahkan ke pasta gigi untuk menguatkan email gigi.", Ne: "Mengisi lampu reklame yang menyala oranye kemerahan.",
  Na: "Bagian dari garam dapur (NaCl) dan bahan pembuat sabun.", Mg: "Bahan paduan ringan dan inti klorofil pada daun.",
  Al: "Bahan kaleng, foil, dan badan pesawat karena ringan dan tahan karat.", Si: "Bahan dasar chip komputer, panel surya, dan kaca.",
  P: "Bahan pupuk dan kepala korek api.", S: "Bahan pembuat asam sulfat dan vulkanisir karet.", Cl: "Mendesinfeksi air minum dan kolam renang.",
  Ar: "Gas pelindung saat mengelas logam dan pengisi bola lampu.", K: "Unsur pupuk dan penting bagi fungsi saraf dan otot.",
  Ca: "Penyusun tulang, gigi, dan kapur serta semen.", Ti: "Paduan kuat dan ringan untuk implan tulang dan pesawat.",
  Cr: "Pelapis krom pada logam agar mengilap dan tahan karat.", Mn: "Campuran baja agar lebih keras dan tahan aus.",
  Fe: "Bahan baja untuk bangunan, jembatan, dan kendaraan.", Co: "Bahan magnet dan elektrode baterai litium.",
  Ni: "Bahan baja nirkarat dan koin.", Cu: "Kabel listrik dan pipa karena penghantar listrik yang baik.", Zn: "Pelapis seng (galvanis) pada atap dan pagar agar tidak berkarat.",
  Ga: "Bahan LED dan semikonduktor.", Ge: "Bahan semikonduktor dan serat optik.", As: "Dulu pembasmi hama; kini bahan semikonduktor dan sangat beracun.",
  Se: "Bahan sel foto dan nutrisi renik bagi tubuh.", Br: "Bahan pemadam api dan beberapa obat.", Kr: "Mengisi lampu kilat dan lampu fotografi.",
  Rb: "Bahan jam atom dan riset fisika.", Sr: "Memberi warna merah pada kembang api.", Zr: "Pelapis batang bahan bakar di reaktor nuklir.",
  Nb: "Campuran baja kuat dan kawat magnet superkonduktor.", Mo: "Campuran baja yang tahan panas.", Tc: "Pelacak radioaktif untuk pencitraan medis.",
  Ru: "Pelapis kontak listrik yang tahan aus.", Rh: "Katalis pada knalpot kendaraan.", Pd: "Katalis pada knalpot kendaraan dan elektronik.",
  Ag: "Perhiasan, peralatan makan, dan kontak listrik.", Cd: "Bahan baterai nikel-kadmium (kini dibatasi karena beracun).", In: "Lapisan layar sentuh pada ponsel.",
  Sn: "Pelapis kaleng makanan dan bahan solder.", Sb: "Campuran timbal pada aki dan penghambat api.", Te: "Bahan panel surya film tipis.",
  I: "Antiseptik (obat merah) dan garam beryodium untuk mencegah gondok.", Xe: "Mengisi lampu sorot mobil dan lampu kilat.",
  Cs: "Bahan jam atom yang sangat akurat.", Ba: "Bubur barium untuk pemeriksaan rontgen saluran cerna.", La: "Bahan lensa kamera dan baterai hibrida.",
  Ce: "Batu pemantik dan katalis knalpot.", Nd: "Bahan magnet kuat pada headphone dan turbin angin.", Sm: "Bahan magnet permanen.",
  Eu: "Fosfor warna merah pada layar dan uang kertas.", Gd: "Zat kontras pada pemindai MRI.", Er: "Penguat sinyal pada serat optik.",
  Hf: "Batang kendali reaktor nuklir.", Ta: "Kapasitor kecil pada ponsel dan implan medis.", W: "Filamen bola lampu pijar karena titik lelehnya sangat tinggi.",
  Re: "Bahan paduan mesin jet.", Os: "Ujung pena dan kontak listrik yang sangat keras.", Ir: "Busi tahan lama dan paduan sangat keras.",
  Pt: "Perhiasan, katalis knalpot, dan obat kanker.", Au: "Perhiasan, cadangan nilai, dan kontak elektronik yang tidak berkarat.",
  Hg: "Termometer dan lampu (kini dibatasi karena beracun).", Tl: "Digunakan terbatas pada detektor inframerah; sangat beracun.", Pb: "Pelat aki mobil dan pelindung radiasi.",
  Bi: "Bahan obat maag dan solder tanpa timbal.", Po: "Sumber radiasi alfa yang sangat radioaktif untuk penelitian.", At: "Dipelajari untuk terapi kanker; sangat langka.",
  Rn: "Gas radioaktif alami dari tanah yang perlu dipantau di rumah.", Fr: "Hanya untuk penelitian karena sangat langka dan radioaktif.",
  Ra: "Dulu untuk cat jam bercahaya; kini dihindari karena radioaktif.", Ac: "Penelitian radioterapi kanker.", Th: "Calon bahan bakar reaktor nuklir.",
  U: "Bahan bakar pembangkit listrik tenaga nuklir.", Pu: "Bahan bakar nuklir dan sumber daya pesawat antariksa.", Am: "Pendeteksi asap (detektor asap rumah).",
};
const GUNA_KAT: Record<Kategori, string> = {
  alkali: "Logam sangat reaktif yang disimpan terendam minyak.", "alkali-tanah": "Logam cukup reaktif yang senyawanya banyak dipakai industri.",
  transisi: "Logam keras yang senyawanya sering berwarna dan dipakai sebagai katalis.", "logam-lain": "Logam lunak dengan titik leleh relatif rendah.",
  metaloid: "Sifatnya di antara logam dan nonlogam sehingga dipakai sebagai semikonduktor.", nonlogam: "Unsur penyusun senyawa kehidupan dan bahan kimia industri.",
  halogen: "Unsur sangat reaktif yang membentuk garam bersama logam.", "gas-mulia": "Gas yang hampir tidak bereaksi sehingga dipakai sebagai gas pelindung.",
  lantanida: "Logam tanah jarang untuk magnet kuat dan fosfor layar.", aktinida: "Unsur radioaktif; hanya sedikit yang dipakai di luar penelitian.",
};
export const kegunaan = (u: Unsur) => GUNA[u.simbol] ?? (u.z >= 104 ? "Unsur buatan yang hanya dibuat di laboratorium dalam jumlah sangat sedikit." : GUNA_KAT[u.kategori]);

export function ringkas(u: Unsur): string {
  const letak = u.golongan === null ? `periode ${u.periode} (deret ${u.kategori})` : `golongan ${u.golongan} periode ${u.periode}`;
  return `${u.nama} (${u.simbol}) ialah ${labelKategori(u.kategori).toLowerCase()} di ${letak} dengan ${elektronValensi(u.z)} elektron di kulit terluar.`;
}
