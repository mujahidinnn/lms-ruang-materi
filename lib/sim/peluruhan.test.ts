import { expect, test } from "vitest";
import { aktivitas, langkah, mulberry32, peluang, sisa, teori } from "./peluruhan";

test("mulberry32 deterministik dan di [0,1)", () => {
  const a = mulberry32(42), b = mulberry32(42);
  for (let i = 0; i < 50; i++) { const x = a(); expect(x).toBe(b()); expect(x >= 0 && x < 1).toBe(true); }
});
test("peluang satu paruh = 0,5; teori N0(1/2)^(t/T)", () => {
  expect(peluang(1)).toBeCloseTo(0.5, 12);
  expect(teori(400, 2)).toBeCloseTo(100, 12);
  expect(teori(400, 0)).toBe(400);
});
test("aktivitas A = ln2/T × N", () => {
  expect(aktivitas(1000, Math.LN2)).toBeCloseTo(1000, 9);
});
test("400 atom setelah 1 paruh: sisa mendekati 200 (±5σ)", () => {
  const alive = new Uint8Array(400).fill(1), r = mulberry32(7);
  for (let i = 0; i < 100; i++) langkah(alive, r, 0.01);
  expect(Math.abs(sisa(alive) - 200)).toBeLessThan(50);
});
test("atom yang sudah meluruh tidak hidup lagi", () => {
  const alive = new Uint8Array(100).fill(1), r = mulberry32(3);
  const n = langkah(alive, r, 5);
  expect(sisa(alive)).toBe(100 - n);
});
