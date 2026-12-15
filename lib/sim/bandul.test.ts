import { expect, test } from "vitest";
import { create, measure, periodExact, periodSmall, step } from "./bandul";

test("periode sudut kecil T = 2π√(L/g)", () => {
  expect(periodSmall(1, 9.8)).toBeCloseTo(2.00709, 4);
  expect(measure(1, 9.8, 5)).toBeCloseTo(periodExact(1, 9.8, 5), 3);
  expect(measure(1, 9.8, 5) / periodSmall(1, 9.8)).toBeCloseTo(1.0005, 3);
});

test("sudut 80° memperpanjang periode 13,7%", () => {
  expect(periodExact(1, 9.8, 80) / periodSmall(1, 9.8)).toBeCloseTo(1.1375, 3);
  expect(measure(1, 9.8, 80) / periodSmall(1, 9.8)).toBeCloseTo(1.1375, 3);
});

test("g Bulan memperpanjang periode, L 4x melipatduakan", () => {
  expect(periodSmall(1, 1.62) / periodSmall(1, 9.8)).toBeCloseTo(Math.sqrt(9.8 / 1.62), 6);
  expect(periodSmall(4, 9.8)).toBeCloseTo(2 * periodSmall(1, 9.8), 8);
});

test("energi mekanik kekal", () => {
  const L = 1.5, g = 9.8, s = create(80);
  const E = () => 0.5 * L * L * s.w * s.w + g * L * (1 - Math.cos(s.th));
  const e0 = E();
  let worst = 0;
  for (let i = 0; i < 240 * 60; i++) { step(s, L, g, 1 / 240); worst = Math.max(worst, Math.abs(E() - e0) / e0); }
  expect(worst).toBeLessThan(1e-3);
});
