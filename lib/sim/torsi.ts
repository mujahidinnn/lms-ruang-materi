// Papan jungkat-jungkit. x = posisi dari titik tumpu (m), kanan positif.
export const g = 9.8;
export const PAPAN = { massa: 4, panjang: 4 };
export const K = 30; // N·m/rad: pegas pemulih (tumpu sedikit di atas pusat papan)
export const MAKS = 0.35; // rad, batas miring papan
export const REDAM = 1; // 2ζ, redaman agak di bawah kritis

export type Beban = { m: number; x: number };

export const torsi = (m: number, lengan: number) => m * g * lengan; // N·m, bertanda

// Torsi searah jarum jam (kanan) dan berlawanan (kiri) terhadap titik tumpu p. Papan ikut dihitung bila `papan`.
export function hitung(beban: Beban[], p = 0, papan = false) {
  const semua = beban.filter((b) => b.m > 0).map((b) => ({ m: b.m, lengan: b.x - p }));
  if (papan) semua.push({ m: PAPAN.massa, lengan: 0 - p });
  let kiri = 0, kanan = 0;
  for (const b of semua) {
    const t = torsi(b.m, b.lengan);
    if (t < 0) kiri += -t; else kanan += t;
  }
  return { kiri, kanan, bersih: kanan - kiri };
}

export function pusatMassa(beban: Beban[], papan = true) {
  const semua = beban.filter((b) => b.m > 0).map((b) => ({ m: b.m, x: b.x }));
  if (papan) semua.push({ m: PAPAN.massa, x: 0 });
  const M = semua.reduce((a, b) => a + b.m, 0);
  return M ? semua.reduce((a, b) => a + b.m * b.x, 0) / M : 0;
}

export const seimbang = (bersih: number) => Math.abs(bersih) < 0.05;

export const sudutSetimbang = (bersih: number) => Math.max(-MAKS, Math.min(MAKS, bersih / K));

export type Papan = { th: number; w: number };

// Momen inersia efektif papan + beban (kg·m²).
export const inersia = (beban: Beban[], p = 0) =>
  (PAPAN.massa * PAPAN.panjang ** 2) / 12 + PAPAN.massa * p * p + beban.reduce((a, b) => a + b.m * (b.x - p) ** 2, 0);

// Euler semi-implisit: I θ'' = τ cosθ − Kθ − redaman. Batas miring = tumbukan tak lenting.
export function langkah(s: Papan, bersih: number, I: number, dt: number): Papan {
  const redam = REDAM * Math.sqrt(K * I); // c = 2ζ√(KI) dengan ζ = REDAM/2
  const a = (bersih * Math.cos(s.th) - K * s.th - redam * s.w) / I;
  let w = s.w + a * dt;
  let th = s.th + w * dt;
  if (th > MAKS) { th = MAKS; w = Math.min(w, 0); }
  if (th < -MAKS) { th = -MAKS; w = Math.max(w, 0); }
  return { th, w };
}

export type Tantangan = { tetap: Beban; diberi: number; jawab: number };
export const TANTANGAN: Tantangan[] = [
  { tetap: { m: 3, x: -2 }, diberi: 4, jawab: 1.5 },
  { tetap: { m: 2, x: -1.5 }, diberi: 3, jawab: 1 },
  { tetap: { m: 6, x: -0.5 }, diberi: 2, jawab: 1.5 },
];
