// Tumbukan partikel 2D: A + B -> C hanya bila energi kinetik relatif sepanjang garis pusat >= Ea.
export const W = 200, H = 120, R = 4;
export const SIGMA_300 = 60; // simpangan baku kecepatan (satuan/detik) pada 300 K
export const EA_DASAR = 1.5 * SIGMA_300 ** 2; // energi aktivasi tanpa katalis (m = 1)
export const EA_KATALIS = 0.5; // faktor penurun Ea
export const DT = 1 / 120;
export const T_AWAL = 3; // jendela pengukuran laju awal (detik simulasi)

export type Parameter = { suhu: number; jumlah: number; katalis: boolean; seed: number };
export type Partikel = { x: number; y: number; vx: number; vy: number; jenis: "A" | "B" | "C" };
export type Keadaan = { p: Partikel[]; t: number; ea: number; riwayat: { t: number; a: number; c: number }[]; sampai: number };

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const eaEfektif = (katalis: boolean) => (katalis ? EA_DASAR * EA_KATALIS : EA_DASAR);

export function awal(par: Parameter): Keadaan {
  const rnd = mulberry32(par.seed);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const skala = Math.sqrt(par.suhu / 300) * SIGMA_300;
  const kolom = 14, baris = 8;
  const sel = Array.from({ length: kolom * baris }, (_, i) => i);
  for (let i = sel.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [sel[i], sel[j]] = [sel[j], sel[i]]; }
  const p: Partikel[] = [];
  for (let k = 0; k < par.jumlah * 2; k++) {
    const c = sel[k], jenis = k < par.jumlah ? "A" : "B";
    // Urutan undian tetap per seed; suhu hanya mengalikan kecepatan.
    const x = ((c % kolom) + 0.5 + (rnd() - 0.5) * 0.4) * (W / kolom);
    const y = (Math.floor(c / kolom) + 0.5 + (rnd() - 0.5) * 0.4) * (H / baris);
    p.push({ x, y, vx: gauss() * skala, vy: gauss() * skala, jenis });
  }
  const s: Keadaan = { p, t: 0, ea: eaEfektif(par.katalis), riwayat: [], sampai: 0 };
  catat(s);
  return s;
}

const hitung = (s: Keadaan, j: string) => s.p.filter((q) => q.jenis === j).length;
function catat(s: Keadaan) {
  s.riwayat.push({ t: s.t, a: hitung(s, "A"), c: hitung(s, "C") });
  s.sampai += 0.25;
}

export function langkah(s: Keadaan, dt = DT) {
  const { p } = s;
  for (const q of p) {
    q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.x < R) { q.x = R; q.vx = Math.abs(q.vx); } else if (q.x > W - R) { q.x = W - R; q.vx = -Math.abs(q.vx); }
    if (q.y < R) { q.y = R; q.vy = Math.abs(q.vy); } else if (q.y > H - R) { q.y = H - R; q.vy = -Math.abs(q.vy); }
  }
  const hapus = new Set<number>();
  for (let i = 0; i < p.length; i++) {
    if (hapus.has(i)) continue;
    for (let j = i + 1; j < p.length; j++) {
      if (hapus.has(j)) continue;
      const a = p[i], b = p[j];
      const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
      if (d2 >= 4 * R * R || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
      const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; // > 0: mendekat
      if (vn <= 0) continue;
      const er = 0.25 * vn * vn; // ½ μ v², μ = ½
      const reaksi = er >= s.ea && a.jenis !== "C" && b.jenis !== "C" && a.jenis !== b.jenis;
      if (reaksi) {
        a.jenis = "C"; a.vx = (a.vx + b.vx) / 2; a.vy = (a.vy + b.vy) / 2; hapus.add(j);
        break;
      }
      a.vx -= vn * nx; a.vy -= vn * ny; b.vx += vn * nx; b.vy += vn * ny; // pantul lenting, massa sama
      const o = (2 * R - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
    }
  }
  if (hapus.size) s.p = p.filter((_, i) => !hapus.has(i));
  s.t += dt;
  while (s.t >= s.sampai) catat(s);
}

export function jalankan(par: Parameter, detik: number): Keadaan {
  const s = awal(par);
  for (let n = Math.round(detik / DT); n > 0; n--) langkah(s);
  return s;
}

export const produk = (s: Keadaan) => hitung(s, "C");
// Laju awal = produk yang terbentuk dalam T_AWAL detik pertama / T_AWAL.
export const lajuAwal = (par: Parameter) => produk(jalankan(par, T_AWAL)) / T_AWAL;
