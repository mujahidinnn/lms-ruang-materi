// Efek fotolistrik: foton dengan energi hf melepas elektron hanya bila hf > W.
export const H = 6.62607015e-34; // J·s (CODATA 2018, eksak)
export const E_CHARGE = 1.602176634e-19; // C (eksak)
export const C_LIGHT = 299792458; // m/s (eksak)

// Fungsi kerja (eV), nilai literatur; seng dan tembaga dibulatkan satu desimal.
export const LOGAM = [
  { id: "sesium", nama: "Sesium", w: 2.14 },
  { id: "kalium", nama: "Kalium", w: 2.3 },
  { id: "natrium", nama: "Natrium", w: 2.75 },
  { id: "seng", nama: "Seng", w: 4.3 },
  { id: "tembaga", nama: "Tembaga", w: 4.7 },
] as const;

export const nmKeHz = (nm: number) => C_LIGHT / (nm * 1e-9);
export const hzKeNm = (hz: number) => (C_LIGHT / hz) * 1e9;
/** Energi foton (eV) untuk panjang gelombang nm. */
export const fotonEv = (nm: number) => (H * nmKeHz(nm)) / E_CHARGE;
/** Energi kinetik maksimum elektron (eV) = hf − W, tidak negatif. */
export const ekMaks = (nm: number, w: number) => Math.max(0, fotonEv(nm) - w);
/** Panjang gelombang ambang (nm): foton tepat sama dengan W. */
export const nmAmbang = (w: number) => hzKeNm(freqAmbang(w));
/** Frekuensi ambang (Hz) = W/h. */
export const freqAmbang = (w: number) => (w * E_CHARGE) / H;
/** Potensial henti (V): eV₀ = Ek maks, jadi nilainya sama dengan Ek maks dalam eV. */
export const potensialHenti = ekMaks;
export const lepas = (nm: number, w: number) => fotonEv(nm) > w;
/** Kelajuan elektron maksimum (m/s), non-relativistik. */
export const kelajuan = (ekEv: number) => Math.sqrt((2 * ekEv * E_CHARGE) / 9.1093837015e-31);
/** Arus foto skala model (µA): sebanding dengan intensitas (0..1) bila ada emisi, 0 bila tidak. */
export const arusFoto = (nm: number, w: number, intensitas: number) => (lepas(nm, w) ? 80 * intensitas : 0);
