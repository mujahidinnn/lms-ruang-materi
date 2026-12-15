import { expect, test } from "vitest";
import { C, fmtDurasi, gamma, gammaMin1, kontraksi, tertinggal, waktuBergerak } from "./relativitas";

test("γ: 0,6c = 1,25; 0,8c = 1,6667; 0,99c = 7,0888", () => {
  expect(gamma(0.6)).toBeCloseTo(1.25, 10);
  expect(gamma(0.8)).toBeCloseTo(1.66667, 4);
  expect(gamma(0.99)).toBeCloseTo(7.0888, 4);
});
test("kontraksi 1 m pada 0,8c = 0,6 m", () => {
  expect(kontraksi(1, 0.8)).toBeCloseTo(0.6, 12);
});
test("dilatasi: 10 jam bumi = 6 jam jam bergerak pada 0,8c", () => {
  expect(waktuBergerak(10, 0.8)).toBeCloseTo(6, 12);
  expect(tertinggal(0.8)).toBeCloseTo(0.4, 12);
});
test("β kecil: γ−1 ≈ β²/2 (jet 250 m/s ≈ 3,5e-13)", () => {
  const b = 250 / C;
  expect(gammaMin1(b)).toBeCloseTo(3.478e-13, 15);
  expect(tertinggal(b)).toBeCloseTo(3.478e-13, 15);
});
test("GPS 3874 m/s: tertinggal ≈ 7,2 µs per hari", () => {
  expect(tertinggal(3874 / C) * 86400 * 1e6).toBeCloseTo(7.2, 1);
});
test("fmtDurasi", () => {
  expect(fmtDurasi(7.2e-6)).toBe("7,20 µs");
  expect(fmtDurasi(0)).toBe("0,00 s");
  expect(fmtDurasi(3600)).toBe("60,0 menit");
});
