import { expect, test } from "vitest";
import { REAKSI, arah, deltaMol, kuosien, langkah, lajuBersih, setimbang, tetapan, ubahKonsentrasi, ubahVolume } from "./kesetimbangan";

const [n2o4, hi] = REAKSI;
const T = (r: typeof n2o4) => r.T[2];

test("Kc pada T0 sama dengan K0; endoterm naik dengan suhu, eksoterm turun", () => {
  expect(tetapan(n2o4, 298)).toBeCloseTo(0.0059, 8);
  expect(tetapan(n2o4, 350)).toBeGreaterThan(tetapan(n2o4, 300));
  expect(tetapan(hi, 800)).toBeLessThan(tetapan(hi, 600));
});

test("setimbang: Q = K, laju bersih 0, tidak bergeser", () => {
  for (const r of REAKSI) {
    const c = setimbang(r, r.awal, T(r));
    expect(kuosien(r, c)).toBeCloseTo(tetapan(r, T(r)), 6);
    expect(Math.abs(lajuBersih(r, c, T(r)))).toBeLessThan(1e-9);
    expect(arah(r, c, T(r))).toBe("setimbang");
  }
});

test("Kc N2O4 pada 350 K dan stoikiometri terjaga", () => {
  const c = setimbang(n2o4, [0.1, 0], 350);
  expect(c[0] + c[1] / 2).toBeCloseTo(0.1, 9);
  expect(c[1] ** 2 / c[0]).toBeCloseTo(tetapan(n2o4, 350), 6);
});

test("integrasi kinetik menuju komposisi setimbang", () => {
  for (const r of REAKSI) {
    let c = r.awal;
    for (let i = 0; i < 20000; i++) c = langkah(r, c, T(r), 0.02);
    const e = setimbang(r, r.awal, T(r));
    c.forEach((x, i) => expect(x).toBeCloseTo(e[i], 4));
  }
});

test("Le Chatelier: tambah pereaksi -> Q<K ke kanan; tambah produk -> ke kiri", () => {
  const e = setimbang(n2o4, n2o4.awal, 350);
  expect(arah(n2o4, ubahKonsentrasi(e, 0, 0.05), 350)).toBe("kanan");
  expect(arah(n2o4, ubahKonsentrasi(e, 1, 0.05), 350)).toBe("kiri");
  expect(arah(n2o4, ubahKonsentrasi(e, 1, -0.05), 350)).toBe("kanan");
});

test("tekanan: volume diperkecil menggeser ke sisi mol gas lebih sedikit; Δn=0 tidak bergeser", () => {
  expect(deltaMol(n2o4)).toBe(1);
  const e = setimbang(n2o4, n2o4.awal, 350);
  expect(arah(n2o4, ubahVolume(e, 1, 0.5), 350)).toBe("kiri");
  expect(arah(n2o4, ubahVolume(e, 1, 2), 350)).toBe("kanan");
  expect(deltaMol(hi)).toBe(0);
  expect(arah(hi, ubahVolume(setimbang(hi, hi.awal, 718), 1, 0.5), 718)).toBe("setimbang");
});

test("suhu: naik -> endoterm ke kanan, eksoterm ke kiri", () => {
  const e1 = setimbang(n2o4, n2o4.awal, 350);
  expect(arah(n2o4, e1, 380)).toBe("kanan");
  const e2 = setimbang(hi, hi.awal, 718);
  expect(arah(hi, e2, 780)).toBe("kiri");
});
