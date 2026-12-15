import { expect, test } from "vitest";
import { ALAT, acak, alat, angkaPenting, bacaDariN, bacaan, benar, caraBaca, dariPosisi, ketidakpastian, kuantisasi, parseAngka, soal, tulis, tulisU } from "./jangka-sorong";

const [j01, j005, mikro] = ALAT;

test("skala utama 23 mm + nonius ke-4 (0,1 mm) = 23,4 mm, dan sebaliknya", () => {
  expect(bacaan(j01, 23, 4)).toBe(23.4);
  expect(dariPosisi(j01, 23.4)).toEqual({ utama: 23, skala: 4, nilai: 23.4 });
});
test("jangka sorong 0,05 mm", () => {
  expect(bacaan(j005, 12, 7)).toBe(12.35);
  expect(dariPosisi(j005, 12.35)).toEqual({ utama: 12, skala: 7, nilai: 12.35 });
  expect(dariPosisi(j005, 0.05)).toEqual({ utama: 0, skala: 1, nilai: 0.05 });
});
test("mikrometer: skala utama kelipatan 0,5 mm + skala putar", () => {
  expect(bacaan(mikro, 5.5, 28)).toBe(5.78);
  expect(dariPosisi(mikro, 5.78)).toEqual({ utama: 5.5, skala: 28, nilai: 5.78 });
  expect(dariPosisi(mikro, 6)).toEqual({ utama: 6, skala: 0, nilai: 6 });
  expect(dariPosisi(mikro, 6.49)).toEqual({ utama: 6, skala: 49, nilai: 6.49 });
});
test("kuantisasi ke skala terkecil terdekat (tahan galat float)", () => {
  expect(kuantisasi(j01, 15.8)).toBe(158);
  expect(kuantisasi(j01, 23.4)).toBe(234);
  expect(kuantisasi(j005, 22.15)).toBe(443);
  expect(kuantisasi(mikro, 1.37)).toBe(137);
  expect(tulis(j01, dariPosisi(j01, 15.83).nilai)).toBe("15,8");
});
test("bolak-balik bacaan <-> posisi untuk semua alat", () => {
  for (const a of ALAT) for (let n = 0; n < 1500; n += 7) {
    const b = bacaDariN(a, n);
    expect(bacaan(a, b.utama, b.skala)).toBe(b.nilai);
    expect(kuantisasi(a, b.nilai)).toBe(n);
    expect(b.skala).toBeLessThan(a.garis);
  }
});
test("ketidakpastian setengah skala terkecil dan angka penting", () => {
  expect(ketidakpastian(j01)).toBeCloseTo(0.05, 10);
  expect(ketidakpastian(j005)).toBeCloseTo(0.025, 10);
  expect(ketidakpastian(mikro)).toBeCloseTo(0.005, 10);
  expect(tulisU(j005)).toBe("0,025");
  expect(angkaPenting("23,4")).toBe(3);
  expect(angkaPenting("23,40")).toBe(4);
  expect(angkaPenting("0,05")).toBe(1);
  expect(angkaPenting("1,37")).toBe(3);
});
test("kuis: parse, penilaian, soal deterministik", () => {
  expect(parseAngka("23,4")).toBe(23.4);
  expect(parseAngka("abc")).toBeNull();
  expect(benar(j01, 23.4, 234)).toBe(true);
  expect(benar(j01, 23.5, 234)).toBe(false);
  expect(acak(1)).toBe(acak(1));
  for (const a of ALAT) for (let s = 1; s < 50; s++) { const n = soal(a, s); expect(n).toBeGreaterThan(0); expect(n).toBe(soal(a, s)); }
  expect(caraBaca(j01, 234)[2]).toBe("Hasil = 23 + 0,4 = 23,4 mm.");
  expect(caraBaca(mikro, 578)[2]).toBe("Hasil = 5,5 + 0,28 = 5,78 mm.");
  expect(alat("mikro")).toBe(mikro);
});
