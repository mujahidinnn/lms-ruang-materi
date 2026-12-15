import { expect, test } from "vitest";
import { PRESETS, collide, create, kinetic, momentum, step } from "./tumbukan";

test("lenting sempurna: 2 kg 3 m/s menumbuk 1 kg diam", () => {
  const r = collide(2, 3, 1, 0, 1);
  expect(r.v1).toBeCloseTo(1);
  expect(r.v2).toBeCloseTo(4);
  expect(kinetic(2, r.v1, 1, r.v2)).toBeCloseTo(kinetic(2, 3, 1, 0));
});

test("tidak lenting: menyatu, Ek hilang 3 J", () => {
  const r = collide(2, 3, 1, 0, 0);
  expect(r.v1).toBeCloseTo(2);
  expect(r.v2).toBeCloseTo(2);
  expect(kinetic(2, 3, 1, 0) - kinetic(2, r.v1, 1, r.v2)).toBeCloseTo(3);
});

test("lenting sebagian e=0,5 dan momentum selalu kekal", () => {
  const r = collide(2, 3, 1, 0, 0.5);
  expect(r.v1).toBeCloseTo(1.5);
  expect(r.v2).toBeCloseTo(3);
  for (const e of [0, 0.3, 0.5, 1]) {
    const q = collide(3, 2, 1.5, -1, e);
    expect(momentum(3, q.v1, 1.5, q.v2)).toBeCloseTo(momentum(3, 2, 1.5, -1));
  }
});

test("simulasi mencapai hasil yang sama dengan rumus", () => {
  for (const p of PRESETS) {
    const s = create(p.m1, p.v1, p.m2, p.v2, p.e);
    for (let i = 0; i < 5000 && !s.done; i++) step(s, 1 / 240);
    const r = collide(p.m1, p.v1, p.m2, p.v2, p.e);
    expect(s.hit).toBeGreaterThan(0);
    expect(s.v1).toBeCloseTo(r.v1);
    expect(s.v2).toBeCloseTo(r.v2);
  }
  const s = create(1, 1, 1, 3, 1); // yang depan lebih cepat: tidak bertumbukan
  for (let i = 0; i < 5000 && !s.done; i++) step(s, 1 / 240);
  expect(s.hit).toBe(-1);
});
