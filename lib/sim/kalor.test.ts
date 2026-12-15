import { expect, test } from "vitest";
import { C_AIR, kalor, kalorTotal, pemanasan, suhuCampuran, suhuWaktu } from "./kalor";

const cu = { m: 0.2, c: 385, T: 100 }, air = { m: 0.5, c: C_AIR, T: 20 };

test("0,2 kg tembaga 100 °C + 0,5 kg air 20 °C -> 49560/2170 = 22,84 °C", () => {
  expect(suhuCampuran(cu, air)).toBeCloseTo(22.84, 2);
});
test("asas Black: Q lepas = Q terima", () => {
  const t = suhuCampuran(cu, air);
  expect(kalor(cu.m, cu.c, cu.T - t)).toBeCloseTo(kalor(air.m, air.c, t - air.T), 8);
});
test("kurva suhu: awal sama dengan T awal, akhir bertemu di T campuran", () => {
  const s0 = suhuWaktu(cu, air, 0), s1 = suhuWaktu(cu, air, 1000);
  expect(s0.a).toBeCloseTo(100, 10);
  expect(s0.b).toBeCloseTo(20, 10);
  expect(s1.a).toBeCloseTo(s1.tf, 6);
  expect(s1.b).toBeCloseTo(s1.tf, 6);
});
test("pemanasan 1 kg dari −20 °C: es -> melebur -> air -> mendidih -> uap", () => {
  expect(pemanasan(1, -20, 21000)).toEqual({ T: -10, fase: "es" });
  expect(pemanasan(1, -20, 42000 + 100e3).fase).toBe("melebur");
  expect(pemanasan(1, -20, 42000 + 334e3 + 4186 * 50)).toEqual({ T: 50, fase: "air" });
  expect(pemanasan(1, -20, 42000 + 334e3 + 418600 + 1e6).fase).toBe("mendidih");
  expect(pemanasan(1, -20, kalorTotal(1, -20, 120)).T).toBeCloseTo(120, 8);
});
