// Peluruhan radioaktif acak: tiap atom meluruh dengan peluang 1 − 2^(−Δt/T½) per langkah.
export const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Waktu paruh literatur dalam satuan masing-masing.
export const ISOTOP = [
  { id: "c14", nama: "C-14", t: 5730, satuan: "tahun" },
  { id: "i131", nama: "I-131", t: 8.02, satuan: "hari" },
  { id: "tc99m", nama: "Tc-99m", t: 6.01, satuan: "jam" },
  { id: "u238", nama: "U-238", t: 4.468, satuan: "miliar tahun" },
] as const;

/** Peluang satu atom meluruh dalam selang dt (dalam satuan waktu paruh). */
export const peluang = (dt: number) => 1 - 0.5 ** dt;
/** Sisa teoretis N0·(1/2)^(t/T½), t dalam satuan waktu paruh. */
export const teori = (n0: number, t: number) => n0 * 0.5 ** t;
/** Aktivitas A = λN dengan λ = ln2/T½ (per satuan waktu isotop). */
export const aktivitas = (n: number, tParuh: number) => (Math.LN2 / tParuh) * n;

/** Satu langkah: ubah alive di tempat, kembalikan jumlah atom yang meluruh. */
export function langkah(alive: Uint8Array, rand: () => number, dt: number) {
  const p = peluang(dt);
  let n = 0;
  for (let i = 0; i < alive.length; i++) if (alive[i] && rand() < p) { alive[i] = 0; n++; }
  return n;
}
export const sisa = (alive: Uint8Array) => alive.reduce((s, x) => s + x, 0);
