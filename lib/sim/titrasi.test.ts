import { expect, test } from "vitest";
import { INDIKATOR, cocok, fase, kurva, ph, ve, warna } from "./titrasi";

const kuat = { asam: "kuat", ca: 0.1, va: 25, cb: 0.1 } as const;
const lemah = { asam: "lemah", ca: 0.1, va: 25, cb: 0.1 } as const;

test("asam kuat: awal, sebelum, tepat, sesudah ekuivalen", () => {
  expect(ph(kuat, 0)).toBeCloseTo(1, 2);
  expect(ph(kuat, 25)).toBeCloseTo(7, 2);
  expect(ph(kuat, 10)).toBeCloseTo(-Math.log10((2.5 - 1) / 35), 3); // 0,04286 M
  expect(ph(kuat, 30)).toBeCloseTo(14 + Math.log10(0.5 / 55), 3);
});

test("asam asetat: awal 2,87, setengah titrasi = pKa, ekuivalen basa", () => {
  expect(Math.abs(ph(lemah, 0) - 2.87)).toBeLessThan(0.01); // eksak 2,875; pendekatan buku ½(pKa - log C) = 2,872
  expect(ph(lemah, 12.5)).toBeCloseTo(-Math.log10(1.8e-5), 2);
  expect(ph(lemah, 25)).toBeCloseTo(8.72, 2);
  expect(ph(lemah, 30)).toBeGreaterThan(11);
});

test("volume ekuivalen, fase, kurva naik monoton", () => {
  expect(ve(kuat)).toBe(25);
  expect(fase(kuat, 0)).toBe("awal");
  expect(fase(kuat, 25)).toBe("ekuivalen");
  expect(fase(kuat, 10)).toBe("sebelum");
  expect(fase(kuat, 26)).toBe("sesudah");
  const k = kurva(lemah, 50);
  for (let i = 1; i < k.length; i++) expect(k[i][1]).toBeGreaterThanOrEqual(k[i - 1][1]);
});

test("indikator: rentang dan warna", () => {
  const [mo, btb, pp] = INDIKATOR;
  expect([mo.lo, mo.hi, btb.lo, btb.hi, pp.lo, pp.hi]).toEqual([3.1, 4.4, 6, 7.6, 8.2, 10]);
  expect(warna(pp, 7)).toBe("rgb(232,239,214)");
  expect(warna(pp, 11)).toBe("rgb(236,72,153)");
  expect(warna(mo, 2)).toBe("rgb(255,90,74)");
});

test("indikator cocok", () => {
  expect(INDIKATOR.map((i) => cocok(kuat, i))).toEqual([true, true, true]);
  expect(INDIKATOR.map((i) => cocok(lemah, i))).toEqual([false, false, true]);
});
