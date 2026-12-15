import { expect, test } from "vitest";
import { create, energies, height, needed, setMass, step } from "./energi";

const run = (s: ReturnType<typeof create>, secs: number) => {
  for (let i = 0; i < secs * 240 && !s.done; i++) step(s, 1 / 240);
};

test("tanpa gesekan Em kekal (Ep+Ek)", () => {
  const s = create(1.5, 2, 0, 3);
  const e0 = s.e0;
  expect(e0).toBeCloseTo(2 * 9.8 * height(1.5, 3));
  let worst = 0;
  for (let i = 0; i < 240 * 20; i++) { step(s, 1 / 240); const e = energies(s); worst = Math.max(worst, Math.abs(e.em - e0) / e0); }
  expect(worst).toBeLessThan(1e-5);
});

test("puncak bukit kedua 3 m dilewati dari 4,8 m, tidak dari tinggi lebih rendah", () => {
  const ok = create(0.3, 1, 0, 3);
  run(ok, 20);
  expect(ok.done).toBe(1);
  const no = create(0.3, 1, 0, 4.95);
  run(no, 20);
  expect(no.done).toBe(0);
  expect(no.back).toBe(true);
  expect(needed(no)).toBeGreaterThan(no.e0);
});

test("gesekan: Em turun, Em + kalor = E0, akhirnya berhenti", () => {
  const s = create(0.5, 2, 0.1, 3);
  let prev = s.e0;
  for (let i = 0; i < 240 * 120 && !s.done; i++) {
    step(s, 1 / 240);
    const e = energies(s);
    expect(e.em).toBeLessThanOrEqual(prev + 1e-3);
    prev = e.em;
  }
  const e = energies(s);
  expect(s.done).toBe(2);
  expect(e.heat).toBeCloseTo(s.e0 - e.em);
  expect(e.heat).toBeGreaterThan(0.5 * s.e0);
});

test("massa hanya menskalakan energi", () => {
  const s = create(2, 1, 0, 3);
  setMass(s, 3);
  expect(s.e0).toBeCloseTo(3 * 9.8 * height(2, 3));
});
