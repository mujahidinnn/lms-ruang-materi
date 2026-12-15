import { expect, test } from "vitest";
import { current, energy, tau, vAt } from "./rc";

test("τ = RC = 1 s dan V(τ) = 63,2% V", () => {
  const t = tau(1000, 1e-3);
  expect(t).toBe(1);
  expect(vAt(0, 10, t, t)).toBeCloseTo(6.3212, 4);
  expect(vAt(0, 10, 5 * t, t) / 10).toBeCloseTo(0.9933, 4);
});

test("pengosongan: V(τ) = 36,8% V awal", () => {
  expect(vAt(10, 0, 1, 1)).toBeCloseTo(3.6788, 4);
});

test("arus awal V/R, nol saat penuh; energi ½CV²", () => {
  expect(current(0, 10, 1000)).toBeCloseTo(0.01, 12);
  expect(current(10, 10, 1000)).toBe(0);
  expect(current(10, 0, 1000)).toBeCloseTo(-0.01, 12);
  expect(energy(1e-3, 10)).toBeCloseTo(0.05, 12);
});
