import { expect, test } from "vitest";
import { forces, limits, step } from "./newton";

const run = (m: number, F: number, s: "es" | "kayu" | "karet", sec: number) => {
  let b = { x: 0, v: 0 };
  for (let i = 0; i < Math.round(sec * 60); i++) b = step(b, m, F, s, 1 / 60);
  return b;
};

test("batas gesekan", () => {
  const l = limits(10, "kayu");
  expect(l.N).toBeCloseTo(98);
  expect(l.fsMax).toBeCloseTo(49);
  expect(l.fk).toBeCloseTo(29.4);
});

test("diam sampai F melewati gesek statis maks", () => {
  expect(run(10, 40, "kayu", 2)).toEqual({ x: 0, v: 0 });
  expect(run(10, 49, "kayu", 2).v).toBe(0);
  const f = forces(10, 40, "kayu", 0);
  expect(f.moving).toBe(false);
  expect(f.f).toBe(40);
  expect(f.a).toBe(0);
});

test("bergerak dengan a = (F - fk)/m", () => {
  const f = forces(10, 60, "kayu", 0);
  expect(f.moving).toBe(true);
  expect(f.f).toBeCloseTo(29.4);
  expect(f.a).toBeCloseTo(3.06);
  const b = run(10, 60, "kayu", 1);
  expect(b.v).toBeCloseTo(3.06, 6);
  expect(b.x).toBeCloseTo(1.53, 6);
});

test("es: 5 N cukup untuk 10 kg; karet: tidak", () => {
  expect(run(10, 15, "es", 1).v).toBeCloseTo((15 - 0.03 * 98) / 10, 6);
  expect(run(10, 15, "karet", 1).v).toBe(0);
});

test("F turun di bawah gesek kinetis: berhenti, tidak mundur", () => {
  let b = run(10, 60, "kayu", 1);
  for (let i = 0; i < 600; i++) b = step(b, 10, 10, "kayu", 1 / 60);
  expect(b.v).toBe(0);
  expect(b.x).toBeGreaterThan(1.53);
});
