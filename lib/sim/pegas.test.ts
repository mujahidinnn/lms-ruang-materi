import { expect, test } from "vitest";
import { create, criticalDamping, energy, frequency, hooke, period, step } from "./pegas";

test("periode dan frekuensi", () => {
  expect(period(0.5, 20)).toBeCloseTo(0.99346, 4);
  expect(frequency(0.5, 20)).toBeCloseTo(1.00659, 4);
  expect(period(2, 8) / period(0.5, 8)).toBeCloseTo(2, 8); // m 4x -> T 2x
  expect(criticalDamping(0.5, 20)).toBeCloseTo(2 * Math.sqrt(10));
});

test("simulasi kembali ke simpangan awal setelah satu periode, energi kekal", () => {
  const p = { m: 0.5, k: 20, c: 0 };
  const s = create(0.1);
  const e0 = energy(s, p);
  const dt = 1 / 240;
  const N = Math.round(period(p.m, p.k) / dt);
  let worst = 0;
  for (let i = 0; i < N * 20; i++) { step(s, p, dt); worst = Math.max(worst, Math.abs(energy(s, p) - e0) / e0); }
  expect(worst).toBeLessThan(1e-6);
  expect(create(0.1).x).toBe(0.1);
  const s2 = create(0.1);
  for (let i = 0; i < N; i++) step(s2, p, dt);
  expect(s2.x).toBeCloseTo(0.1, 3);
});

test("redaman cocok dengan solusi analitik", () => {
  const p = { m: 0.5, k: 20, c: 0.4 };
  const s = create(0.1);
  for (let i = 0; i < 480; i++) step(s, p, 1 / 240); // t = 2 s
  const g = p.c / (2 * p.m), wd = Math.sqrt(p.k / p.m - g * g);
  const x = 0.1 * Math.exp(-g * 2) * (Math.cos(wd * 2) + (g / wd) * Math.sin(wd * 2));
  expect(s.x).toBeCloseTo(x, 6);
  expect(energy(s, p)).toBeLessThan(energy(create(0.1), p));
});

test("Hukum Hooke", () => {
  const h = hooke(0.5, 20);
  expect(h.f).toBeCloseTo(4.9);
  expect(h.dx).toBeCloseTo(0.245);
});
