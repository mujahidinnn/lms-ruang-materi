import { expect, test } from "vitest";
import { jet, pipe, tankFlow, torricelli } from "./bernoulli";

test("venturi: d 10 cm -> 5 cm, v1 2 m/s => v2 8 m/s, P2 = 170 kPa", () => {
  const r = pipe({ d1: 10, d2: 5, dh: 0, p1: 200, v1: 2 });
  expect(r.v2).toBeCloseTo(8, 9);
  expect(r.p2).toBeCloseTo(170000, 6);
  expect(r.q).toBeCloseTo(0.015708, 5);
  expect(r.dHead).toBeCloseTo(30000 / 9800, 9);
});

test("konstanta Bernoulli sama di kedua titik, juga dengan beda tinggi", () => {
  const r = pipe({ d1: 12, d2: 6, dh: 2, p1: 250, v1: 1.5 });
  expect(r.k2).toBeCloseTo(r.k1, 6);
  expect(r.p2).toBeCloseTo(250000 + 0.5 * 1000 * (2.25 - 36) - 1000 * 9.8 * 2, 6);
});

test("kavitasi bila P2 <= 0", () => {
  expect(pipe({ d1: 16, d2: 4, dh: 0, p1: 100, v1: 4 }).cavitation).toBe(true);
});

test("Torricelli v = √(2gh)", () => {
  expect(torricelli(5)).toBeCloseTo(9.8995, 3);
  expect(torricelli(1.25)).toBeCloseTo(4.9497, 3);
  expect(tankFlow(5, 2)).toBeCloseTo(Math.PI * 0.0001 * 9.8995, 5);
  expect(jet(4, 1)).toBeCloseTo(4, 9);
});
