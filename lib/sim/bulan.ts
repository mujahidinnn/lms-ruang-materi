// Fase Bulan dari geometri Matahari-Bumi-Bulan. Hari 0 = bulan baru (Bulan searah Matahari).
export const SINODIK = 29.53; // hari
export const TILT_DEG = 5.145; // kemiringan orbit Bulan terhadap ekliptika
export const JARAK_KM = 384400;

// Elongasi (sudut Matahari-Bumi-Bulan diukur dari bulan baru), radian.
export const elongasi = (hari: number) => (2 * Math.PI * hari) / SINODIK;

// Pecahan piringan yang terang (0..1) = (1 − cos θ)/2.
export const iluminasi = (hari: number) => (1 - Math.cos(elongasi(hari))) / 2;

export const NAMA = ["Bulan baru", "Sabit awal", "Kuartal pertama", "Cembung awal", "Purnama", "Cembung akhir", "Kuartal akhir", "Sabit akhir"] as const;

// Delapan fase, tiap fase berpusat pada kelipatan SINODIK/8 (bulan baru dan purnama sempit).
export const namaFase = (hari: number) => NAMA[Math.round((((hari % SINODIK) + SINODIK) % SINODIK) / (SINODIK / 8)) % 8];

export const waxing = (hari: number) => ((hari % SINODIK) + SINODIK) % SINODIK < SINODIK / 2;

// Simpangan maksimum Bulan dari bidang ekliptika (km) = jarak × sin 5,145°.
export const simpanganMaks = () => JARAK_KM * Math.sin((TILT_DEG * Math.PI) / 180);

// Gerhana hanya bila sejajar (hari ≈ 0 atau 14,77); kembalikan jenisnya bila dalam ambang hari.
export function sejajar(hari: number, ambang = 0.5) {
  const h = ((hari % SINODIK) + SINODIK) % SINODIK;
  if (h < ambang || h > SINODIK - ambang) return "matahari" as const;
  if (Math.abs(h - SINODIK / 2) < ambang) return "bulan" as const;
  return null;
}
