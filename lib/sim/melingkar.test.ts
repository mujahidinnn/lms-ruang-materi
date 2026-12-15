import { expect, test } from "vitest";
import { advance, centripetal, force, freq, omega, point, release, speed, start } from "./melingkar";

test("besaran GMB r = 0,5 m, T = 2 s", () => {
  expect(omega(2)).toBeCloseTo(Math.PI, 9);
  expect(speed(0.5, 2)).toBeCloseTo(1.5708, 4);
  expect(centripetal(0.5, 2)).toBeCloseTo(4.9348, 4);
  expect(centripetal(0.5, 2)).toBeCloseTo(speed(0.5, 2) ** 2 / 0.5, 9);
  expect(force(2, 0.5, 2)).toBeCloseTo(9.8696, 4);
  expect(freq(2)).toBe(0.5);
});

test("satu periode = satu putaran", () => {
  let s = start();
  for (let i = 0; i < 240; i++) s = advance(s, 4, 1 / 60); // 4 s
  expect(s.theta).toBeCloseTo(2 * Math.PI, 9);
  expect(point(s, 1).x).toBeCloseTo(1, 9);
});

test("tali putus: lurus searah garis singgung", () => {
  let s = { ...start(), theta: Math.PI / 2 };
  s = release(s, 1, 4);
  expect(s.x).toBeCloseTo(0, 9);
  expect(s.y).toBeCloseTo(1, 9);
  expect(s.vx).toBeCloseTo(-Math.PI / 2, 9);
  expect(s.vy).toBeCloseTo(0, 9);
  for (let i = 0; i < 60; i++) s = advance(s, 4, 1 / 60);
  expect(s.free).toBe(true);
  expect(s.x).toBeCloseTo(-Math.PI / 2, 9);
  expect(s.y).toBeCloseTo(1, 9);
  expect(Math.hypot(s.x, s.y)).toBeGreaterThan(1); // menjauhi pusat
  expect(release(s, 1, 4)).toBe(s);
});
