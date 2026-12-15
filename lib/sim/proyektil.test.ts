import { expect, test } from "vitest";
import { GRAV, TARGET_R, at, flight, hit, path } from "./proyektil";

test("45 derajat, 20 m/s, Bumi", () => {
  const f = flight(45, 20, 0, GRAV.Bumi);
  expect(f.range).toBeCloseTo(40.82, 2);
  expect(f.range).toBeCloseTo((20 ** 2 * Math.sin(Math.PI / 2)) / 9.8, 9);
  expect(f.hmax).toBeCloseTo(10.2, 2);
  expect(f.T).toBeCloseTo(2.886, 3);
});

test("rumus tertutup tanpa ketinggian", () => {
  for (const [a, v] of [[30, 25], [60, 18], [15, 40]]) {
    const f = flight(a, v, 0, 3.71);
    const r = (v * v * Math.sin((2 * a * Math.PI) / 180)) / 3.71;
    expect(f.range).toBeCloseTo(r, 9);
    expect(f.T).toBeCloseTo((2 * v * Math.sin((a * Math.PI) / 180)) / 3.71, 9);
  }
});

test("Bulan lebih jauh 9,8/1,62 kali", () => {
  expect(flight(45, 20, 0, 1.62).range / flight(45, 20, 0, 9.8).range).toBeCloseTo(9.8 / 1.62, 9);
});

test("ketinggian awal, sudut 0, dan 90", () => {
  const f = flight(0, 10, 20, 9.8); // jatuh horizontal dari 20 m
  expect(f.T).toBeCloseTo(Math.sqrt((2 * 20) / 9.8), 9);
  expect(f.range).toBeCloseTo(10 * Math.sqrt(40 / 9.8), 9);
  expect(f.hmax).toBe(20);
  expect(flight(90, 20, 0, 9.8).range).toBeCloseTo(0, 9);
  const p = at(flight(45, 20, 5, 9.8), 5, 9.8, flight(45, 20, 5, 9.8).T);
  expect(p.y).toBeCloseTo(0, 9);
});

test("jejak dan target", () => {
  const f = flight(45, 20, 0, 9.8), pts = path(f, 0, 9.8);
  expect(pts[0]).toEqual({ x: 0, y: 0 });
  expect(pts[60].x).toBeCloseTo(f.range, 9);
  expect(Math.max(...pts.map((q) => q.y))).toBeCloseTo(f.hmax, 1);
  expect(hit(flight(45, Math.sqrt(50 * 9.8), 0, 9.8).range, 50)).toBe(true);
  expect(hit(40.82, 50)).toBe(false);
  expect(hit(50 + TARGET_R, 50)).toBe(true);
});
