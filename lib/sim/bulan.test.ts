import { expect, test } from "vitest";
import { iluminasi, namaFase, sejajar, simpanganMaks, waxing } from "./bulan";

test("iluminasi 0% hari 0, 100% hari 14,77, 50% kuartal", () => {
  expect(iluminasi(0)).toBe(0);
  expect(iluminasi(14.77)).toBeCloseTo(1, 5);
  expect(iluminasi(29.53 / 4)).toBeCloseTo(0.5, 12);
  expect(iluminasi(29.53)).toBeCloseTo(0, 12);
});

test("nama fase dalam Indonesia", () => {
  expect(namaFase(0)).toBe("Bulan baru");
  expect(namaFase(3.7)).toBe("Sabit awal");
  expect(namaFase(7.4)).toBe("Kuartal pertama");
  expect(namaFase(11)).toBe("Cembung awal");
  expect(namaFase(14.77)).toBe("Purnama");
  expect(namaFase(18.5)).toBe("Cembung akhir");
  expect(namaFase(22)).toBe("Kuartal akhir");
  expect(namaFase(26)).toBe("Sabit akhir");
  expect(namaFase(29.5)).toBe("Bulan baru");
});

test("waxing dan gerhana", () => {
  expect(waxing(7)).toBe(true);
  expect(waxing(22)).toBe(false);
  expect(sejajar(0.2)).toBe("matahari");
  expect(sejajar(14.8)).toBe("bulan");
  expect(sejajar(7)).toBeNull();
  expect(simpanganMaks()).toBeGreaterThan(34000);
});
