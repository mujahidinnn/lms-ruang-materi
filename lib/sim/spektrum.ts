// Model Bohr hidrogen.
// Energi foton: E = 13,6·(1/nf² − 1/ni²) eV (13,6 eV = energi ionisasi dari n=1).
// Panjang gelombang: rumus Rydberg 1/λ = R_H·(1/nf² − 1/ni²) dengan R_H = 1,09677583×10⁷ m⁻¹
// (massa tereduksi proton-elektron), lalu dibagi indeks bias udara 1,00029. Hasil: λ udara,
// yaitu angka buku (Hα = 656,3 nm). Nilai vakum Hα = 656,47 nm; dengan R∞ (inti tak hingga
// berat) 656,11 nm. Semua tampilan memakai λ udara agar konsisten.
export const E_ION = 13.6; // eV
export const R_H = 1.09677583e7; // m⁻¹
export const N_UDARA = 1.00029;
export const MAX_N = 7;

export const energyLevel = (n: number) => -E_ION / (n * n); // eV
export const photonEnergy = (ni: number, nf: number) => Math.abs(E_ION * (1 / (nf * nf) - 1 / (ni * ni))); // eV

// Panjang gelombang di udara (nm) untuk lompatan antara dua kulit (n berbeda).
export function wavelength(ni: number, nf: number) {
  const k = Math.abs(1 / (nf * nf) - 1 / (ni * ni));
  return 1e9 / (R_H * k * N_UDARA);
}

export const kind = (ni: number, nf: number) => (ni > nf ? "emisi" : ni < nf ? "absorpsi" : "diam");

export const SERIES = [
  { nf: 1, name: "Lyman", region: "UV" },
  { nf: 2, name: "Balmer", region: "tampak" },
  { nf: 3, name: "Paschen", region: "IR" },
  { nf: 4, name: "Brackett", region: "IR" },
  { nf: 5, name: "Pfund", region: "IR" },
  { nf: 6, name: "Humphreys", region: "IR" },
] as const;

export const seriesLines = (nf: number, count = 6) =>
  Array.from({ length: count }, (_, k) => ({ ni: nf + 1 + k, nm: wavelength(nf + 1 + k, nf) })).filter((l) => l.ni <= MAX_N);

export const region = (nm: number) => (nm < 380 ? "UV" : nm > 750 ? "IR" : "tampak");

// Warna garis menurut λ tampak (aproksimasi Bruton); UV keunguan pucat, IR merah tua.
export function colorOf(nm: number) {
  if (nm < 380) return "#a78bfa";
  if (nm > 750) return "#b45a4a";
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = (440 - nm) / 60; b = 1; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = (510 - nm) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = (645 - nm) / 65; }
  else r = 1;
  const f = nm < 420 ? 0.35 + (0.65 * (nm - 380)) / 40 : nm > 700 ? 0.35 + (0.65 * (750 - nm)) / 50 : 1;
  const h = (x: number) => Math.round(255 * (x * f) ** 0.8).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}
