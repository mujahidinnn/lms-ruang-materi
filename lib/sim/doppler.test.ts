import { expect, test } from "vitest";
import { V, freqBack, freqFront, machAngle, rings } from "./doppler";

test("Doppler sumber mendekati / menjauhi pendengar diam", () => {
  expect(freqFront(440, 34)).toBeCloseTo((440 * 343) / 309, 6);
  expect(freqFront(440, 34)).toBeCloseTo(488.41, 2);
  expect(freqBack(440, 34)).toBeCloseTo(400.32, 2);
  expect(freqFront(440, 0)).toBe(440);
  expect(freqBack(440, 0)).toBe(440);
});

test("pendengar mendekat dan supersonik", () => {
  expect(freqFront(440, 0, 34.3)).toBeCloseTo(484);
  expect(freqFront(440, V)).toBeNull();
  expect(freqFront(440, 1.5 * V)).toBeNull();
  expect(freqBack(440, 1.5 * V)).toBeCloseTo((440 * 343) / (343 * 2.5));
});

test("kerucut Mach", () => {
  expect(machAngle(1)).toBeNull();
  expect(machAngle(0.5)).toBeNull();
  expect(machAngle(2)).toBeCloseTo(30, 6);
  expect(machAngle(1.5)).toBeCloseTo(41.81, 2);
});

test("rings", () => {
  const r = rings(1.2, 10, 40, 0.5, 20, 9);
  expect(r.map((q) => q.x)).toEqual([20, 25, 30]);
  expect(r.map((q) => q.r)).toEqual([48, 28, 8].map((v) => expect.closeTo(v, 6)));
  expect(rings(20, 0, 40, 0.5, 0, 2).every((q) => q.r <= 80)).toBe(true);
});
