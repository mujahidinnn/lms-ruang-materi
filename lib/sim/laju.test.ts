import { expect, test } from "vitest";
import { EA_DASAR, awal, eaEfektif, jalankan, lajuAwal, mulberry32, produk } from "./laju";

const dasar = { suhu: 300, jumlah: 25, katalis: false, seed: 7 };
const jumlahSeed = (f: (seed: number) => number) => [1, 2, 3, 4, 5].reduce((s, k) => s + f(k), 0);

test("PRNG ber-seed deterministik", () => {
  const a = mulberry32(42), b = mulberry32(42);
  expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  expect(jalankan(dasar, 2).p).toEqual(jalankan(dasar, 2).p);
});

test("suhu lebih tinggi -> laju awal lebih besar (seed sama)", () => {
  expect(lajuAwal({ ...dasar, suhu: 500 })).toBeGreaterThan(lajuAwal({ ...dasar, suhu: 300 }));
  expect(jumlahSeed((seed) => lajuAwal({ ...dasar, seed, suhu: 600 }))).toBeGreaterThan(jumlahSeed((seed) => lajuAwal({ ...dasar, seed, suhu: 300 })));
});

test("katalis menurunkan Ea dan menaikkan laju", () => {
  expect(eaEfektif(true)).toBeLessThan(EA_DASAR);
  expect(lajuAwal({ ...dasar, katalis: true })).toBeGreaterThan(lajuAwal(dasar));
  expect(jumlahSeed((seed) => lajuAwal({ ...dasar, seed, katalis: true }))).toBeGreaterThan(jumlahSeed((seed) => lajuAwal({ ...dasar, seed })));
});

test("konsentrasi lebih tinggi -> laju lebih besar; massa terjaga", () => {
  expect(jumlahSeed((seed) => lajuAwal({ ...dasar, seed, jumlah: 40 }))).toBeGreaterThan(jumlahSeed((seed) => lajuAwal({ ...dasar, seed, jumlah: 10 })));
  const s = jalankan({ ...dasar, katalis: true }, 10);
  const A = s.p.filter((q) => q.jenis === "A").length, B = s.p.filter((q) => q.jenis === "B").length;
  expect(A + produk(s)).toBe(25);
  expect(B + produk(s)).toBe(25);
  expect(awal(dasar).p).toHaveLength(50);
  expect(s.riwayat.length).toBeGreaterThan(30);
});
