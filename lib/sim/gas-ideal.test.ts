import { expect, test } from "vitest";
import { R, T_MAX, V_MAX, V_MIN, apply, makeParts, pressure, speedFor, step, volumeFor, vrms } from "./gas-ideal";

test("1 mol, 273,15 K, 22,414 L -> 101,325 kPa", () => {
  expect(pressure(1, 273.15, 22.414) / 1e3).toBeCloseTo(101.325, 1);
  expect(volumeFor(1, 273.15, 101325)).toBeCloseTo(22.414, 2);
});

test("isotermal: PV tetap; isokhorik: P/T tetap; isobarik: V/T tetap", () => {
  const s = { n: 0.2, T: 300, V: 4 };
  const a = apply("isotermal", s, 0, { V: 2 });
  expect(pressure(a.n, a.T, a.V)).toBeCloseTo(2 * pressure(s.n, s.T, s.V), 6);
  const k = apply("isokhorik", s, 0, { T: 600 });
  expect(pressure(k.n, k.T, k.V)).toBeCloseTo(2 * pressure(s.n, s.T, s.V), 6);
  const p0 = pressure(0.2, 200, 2);
  const b = apply("isobarik", { n: 0.2, T: 200, V: 2 }, p0, { T: 400 });
  expect(b.V).toBeCloseTo(4, 6);
  expect(pressure(b.n, b.T, b.V)).toBeCloseTo(p0, 3);
});

test("batas geser dihormati (isobarik: T ikut mentok)", () => {
  const p0 = pressure(0.2, 300, 4);
  const b = apply("isobarik", { n: 0.2, T: 300, V: 4 }, p0, { T: T_MAX });
  expect(b.V).toBe(V_MAX);
  expect(pressure(b.n, b.T, b.V)).toBeCloseTo(p0, 3);
  expect(apply("isotermal", { n: 0.2, T: 300, V: 2 }, 0, { V: 0.1 }).V).toBe(V_MIN);
});

test("kelajuan ∝ √T, partikel tetap di dalam kotak, tumbukan piston terhitung", () => {
  expect(vrms(300)).toBeCloseTo(516.8, 0);
  expect(vrms(1200) / vrms(300)).toBeCloseTo(2, 6);
  expect(speedFor(1200) / speedFor(300)).toBeCloseTo(2, 6);
  const ps = makeParts(40);
  let hits = 0;
  for (let i = 0; i < 600; i++) hits += step(ps, 1 / 60, 0.6, 1.5, speedFor(300));
  expect(hits).toBeGreaterThan(0);
  expect(ps.every((p) => p.x >= 0 && p.x <= 0.6 && p.y >= 0 && p.y <= 1)).toBe(true);
  expect(R).toBeCloseTo(8.3145, 4);
});
