import { expect, test } from "vitest";
import { MEDIA, critical, reflectance, refract } from "./refraksi";

test("udara -> kaca 30°", () => {
  expect(refract(1, 1.5, 30).theta2).toBeCloseTo(19.47, 2);
  expect(refract(1, 1.33, 45).theta2).toBeCloseTo(32.1, 1);
});

test("sudut kritis", () => {
  expect(critical(1.5, 1)).toBeCloseTo(41.81, 2);
  expect(critical(1.33, 1)).toBeCloseTo(48.75, 2);
  expect(critical(2.42, 1)).toBeCloseTo(24.41, 2);
  expect(critical(1, 1.5)).toBeNull();
});

test("pemantulan sempurna", () => {
  expect(refract(1.5, 1, 41).theta2).not.toBeNull();
  expect(refract(1.5, 1, 42).theta2).toBeNull();
  expect(reflectance(1.5, 1, 60)).toBe(1);
});

test("Fresnel", () => {
  expect(reflectance(1, 1.5, 0)).toBeCloseTo(0.04, 4);
  expect(reflectance(1, 1.5, 89)).toBeGreaterThan(0.8);
  expect(MEDIA.map((m) => m.n)).toEqual([1, 1.33, 1.5, 2.42]);
});
