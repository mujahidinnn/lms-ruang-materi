import { expect, test } from "vitest";
import { GAMMA, area, cycle, stateAt } from "./carnot";

test("600 K / 300 K: η = 50%", () => {
  const c = cycle(600, 300, GAMMA.mono);
  expect(c.eta).toBeCloseTo(0.5, 12);
  expect(c.w / c.qh).toBeCloseTo(0.5, 12);
  expect(c.qh).toBeCloseTo(8.314 * 600 * Math.LN2, 6); // ≈ 3458 J
  expect(c.qc).toBeCloseTo(8.314 * 300 * Math.LN2, 6);
});

test("adiabatik monoatomik: Vc = Vb·(Th/Tc)^1,5", () => {
  const c = cycle(600, 300, GAMMA.mono);
  expect(c.vc).toBeCloseTo(0.004 * 2 ** 1.5, 9);
  expect(stateAt(c, 1.999999).t).toBeCloseTo(300, 3);
  expect(stateAt(c, 3.999999).t).toBeCloseTo(600, 2);
});

test("luas siklus P-V = kerja W", () => {
  for (const g of [GAMMA.mono, GAMMA.di]) {
    const c = cycle(700, 350, g);
    expect(area(c) / c.w).toBeCloseTo(1, 3);
  }
});

test("P·V^γ konstan sepanjang adiabat", () => {
  const c = cycle(500, 300, GAMMA.mono);
  const a = stateAt(c, 1), b = stateAt(c, 1.7);
  expect(a.p * a.v ** c.gamma).toBeCloseTo(b.p * b.v ** c.gamma, 3);
});
