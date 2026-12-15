import { expect, test } from "vitest";
import { E_ION, colorOf, energyLevel, photonEnergy, region, seriesLines, wavelength } from "./spektrum";

test("Balmer (λ udara): 656,3 / 486,1 / 434,0 / 410,2 nm", () => {
  expect(wavelength(3, 2)).toBeCloseTo(656.3, 0);
  expect(wavelength(3, 2)).toBeCloseTo(656.28, 1);
  expect(wavelength(4, 2)).toBeCloseTo(486.1, 0);
  expect(wavelength(5, 2)).toBeCloseTo(434.0, 0);
  expect(wavelength(6, 2)).toBeCloseTo(410.2, 0);
});

test("Lyman-α 121,5 nm (UV), Paschen-α 1875 nm (IR)", () => {
  expect(wavelength(2, 1)).toBeCloseTo(121.5, 0);
  expect(region(wavelength(2, 1))).toBe("UV");
  expect(wavelength(4, 3)).toBeCloseTo(1874.6, 0);
  expect(region(wavelength(4, 3))).toBe("IR");
  expect(region(wavelength(3, 2))).toBe("tampak");
});

test("energi: ionisasi 13,6 eV, n=3→2 = 1,89 eV, simetris emisi/absorpsi", () => {
  expect(E_ION).toBe(13.6);
  expect(photonEnergy(Infinity, 1)).toBeCloseTo(13.6, 12);
  expect(energyLevel(1)).toBeCloseTo(-13.6, 12);
  expect(photonEnergy(3, 2)).toBeCloseTo(1.889, 3);
  expect(photonEnergy(2, 3)).toBeCloseTo(photonEnergy(3, 2), 12);
  expect(wavelength(2, 3)).toBeCloseTo(wavelength(3, 2), 9);
});

test("hc/E sesuai λ vakum dalam 0,1%", () => {
  expect((1239.84 / photonEnergy(3, 2)) / (wavelength(3, 2) * 1.00029)).toBeCloseTo(1, 2);
});

test("garis deret dan warna", () => {
  expect(seriesLines(2).length).toBe(5);
  expect(colorOf(656.3)).toMatch(/^#ff/);
  expect(colorOf(486.1)).not.toBe(colorOf(434));
});
