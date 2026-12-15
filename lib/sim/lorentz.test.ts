import { expect, test } from "vitest";
import { E, ME, dur, force, len, orbit, period, radius } from "./lorentz";

test("elektron 1e6 m/s di B = 1 mT: r = 5,69 mm", () => {
  const r = radius(-1, ME, 1e6, 1e-3);
  expect(r * 1e3).toBeCloseTo(5.686, 2);
  expect(len(r)).toBe("5,69 mm");
});

test("periode T = 2πm/(qB) tidak bergantung v", () => {
  expect(period(-1, ME, 1e-3)).toBeCloseTo(3.5724e-8, 11);
  expect(dur(period(-1, ME, 1e-3))).toBe("35,7 ns");
});

test("gaya F = qvB; B=0 atau q=0 -> lurus", () => {
  expect(force(-1, 1e6, 1e-3)).toBeCloseTo(E * 1e3, 20);
  expect(radius(-1, ME, 1e6, 0)).toBe(Infinity);
  expect(radius(0, ME, 1e6, 1e-3)).toBe(Infinity);
  expect(period(-1, ME, 0)).toBe(Infinity);
});

test("arah gaya: q+ , B keluar -> gaya ke bawah (-y); q− -> ke atas", () => {
  expect(orbit(1, 1, 1, 0).fy).toBeCloseTo(-1);
  expect(orbit(-1, 1, 1, 0).fy).toBeCloseTo(1);
  expect(orbit(1, -1, 1, 0).fy).toBeCloseTo(1); // B masuk membalik
});

test("lintasan: kembali ke asal setelah satu periode, gaya tegak lurus v", () => {
  const o = orbit(1, 1, 2, 2 * Math.PI);
  expect(o.x).toBeCloseTo(0);
  expect(o.y).toBeCloseTo(0);
  const h = orbit(1, 1, 2, 1);
  expect(h.vx * h.fx + h.vy * h.fy).toBeCloseTo(0);
  expect(Math.hypot(h.x, h.y + 2)).toBeCloseTo(2); // pusat (0,-r)
  expect(orbit(1, 1, Infinity, 3).y).toBe(0);
});
