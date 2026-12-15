import { expect, test } from "vitest";
import { PRESETS, coulomb, fieldAt, nearestPair, si, stepProbe } from "./medan-listrik";

test("Coulomb 1 µC & 1 µC pada 0,1 m", () => {
  expect(coulomb(1, 1, 0.1)).toBeCloseTo(0.899, 3);
  expect(coulomb(1, -1, 0.1)).toBeCloseTo(-0.899, 3); // tarik-menarik
  expect(coulomb(1, 1, 0)).toBe(0);
});

test("medan satu muatan: E = kq/r²", () => {
  const { ex, ey } = fieldAt([{ x: 0, y: 0, q: 1 }], 0.3, 0);
  expect(ex / 99861.7).toBeCloseTo(1, 1); // 8,98755e9 × 1e-6 / 0,09 (pelunak 2 cm: selisih < 1%)
  expect(ey).toBeCloseTo(0);
});

test("dipol: medan di titik tengah searah dari + ke −, sejenis: nol", () => {
  expect(fieldAt(PRESETS.dipol, 0.25, 0.25).ex).toBeGreaterThan(0);
  expect(fieldAt(PRESETS.sejenis, 0.25, 0.25).e).toBeCloseTo(0, 6);
});

test("muatan uji ditolak muatan + dan tertarik muatan −", () => {
  let p = { x: 0.3, y: 0.25, vx: 0, vy: 0 };
  for (let i = 0; i < 120; i++) p = stepProbe(p, [{ x: 0.2, y: 0.25, q: 2 }], 1 / 240);
  expect(p.x).toBeGreaterThan(0.3);
  let n = { x: 0.3, y: 0.25, vx: 0, vy: 0 };
  for (let i = 0; i < 120; i++) n = stepProbe(n, [{ x: 0.2, y: 0.25, q: -2 }], 1 / 240);
  expect(n.x).toBeLessThan(0.3);
});

test("pasangan terdekat dan format", () => {
  expect(nearestPair(PRESETS.dipol)!.r).toBeCloseTo(0.14, 6);
  expect(nearestPair([])).toBeNull();
  expect(si(0.899, "N")).toBe("899 mN");
  expect(si(99860, "N/C")).toBe("99,9 kN/C");
});
