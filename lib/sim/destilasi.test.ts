import { expect, test } from "vitest";
import { FRAKSI_MINYAK, TD_AIR, TD_ETANOL, fraksiMol, jarakZat, langkah, mulai, penguapan, persenEtanolDistilat, pEtanol, pAir, rf, komposisiUap, tekananCampuran, tertahan, titikDidih, uap, volumeDistilat, terkumpul } from "./destilasi";

test("Antoine: titik didih murni pada 760 mmHg", () => {
  expect(pEtanol(TD_ETANOL)).toBeCloseTo(760, -1);
  expect(pAir(TD_AIR)).toBeCloseTo(760, -1);
  expect(titikDidih(1)).toBeCloseTo(TD_ETANOL, 0);
  expect(titikDidih(0)).toBeCloseTo(TD_AIR, 0);
});
test("Raoult: titik didih turun dengan x etanol, uap lebih kaya etanol", () => {
  let t = 101;
  for (const x of [0.05, 0.1, 0.2, 0.4, 0.6, 0.8, 0.95]) {
    const tb = titikDidih(x);
    expect(tb).toBeLessThan(t); t = tb;
    expect(tekananCampuran(x, tb)).toBeCloseTo(760, 3);
    expect(uap(x)).toBeGreaterThan(x);
  }
  expect(uap(0)).toBeCloseTo(0, 6);
  expect(uap(1)).toBeCloseTo(1, 6);
});
test("fraksi mol dari % volume 40", () => expect(fraksiMol(40)).toBeCloseTo(0.17, 2));

test("distilasi etanol-air: suhu naik ke titik didih, distilat awal kaya etanol, suhu naik saat etanol habis", () => {
  const d = mulai("etanol", 40);
  for (let i = 0; i < 40 * 50 && d.T < titikDidih(fraksiMol(40)) - 0.02; i++) langkah(d, 0.02, 1);
  expect(d.T).toBeCloseTo(titikDidih(fraksiMol(40)), 1);
  expect(komposisiUap(d)).toBeGreaterThan(0.3);
  const T0 = d.T;
  for (let i = 0; i < 400; i++) langkah(d, 0.02, 1);
  expect(persenEtanolDistilat(d)).toBeGreaterThan(55);
  expect(d.T).toBeGreaterThan(T0);
  for (let i = 0; i < 20000 && !d.selesai; i++) langkah(d, 0.02, 1);
  expect(d.selesai).toBe(true);
  expect(d.T).toBeGreaterThan(97);
  expect(volumeDistilat(d)).toBeGreaterThan(80);
  expect(persenEtanolDistilat(d)).toBeCloseTo(40, 0); // semua habis: komposisi total = awal
});
test("daya 0 tidak memanaskan", () => { const d = mulai("etanol"); langkah(d, 1, 0); expect(d.T).toBe(25); });
test("garam-air: distilat air murni, suhu didih naik", () => {
  const d = mulai("garam");
  for (let i = 0; i < 20000 && !d.selesai; i++) langkah(d, 0.02, 1);
  expect(d.b).toBe(3.5); // garam tidak ikut menguap
  expect(d.da + d.a).toBeCloseTo(100, 6);
  expect(d.T).toBeGreaterThan(100.5);
});
test("minyak bumi: fraksi terkumpul menurut suhu", () => {
  const d = mulai("minyak");
  d.T = 100; const a = terkumpul(d);
  expect(a[0]).toBeCloseTo(FRAKSI_MINYAK[0].bagian, 9);
  expect(a[1]).toBeGreaterThan(0); expect(a[2]).toBe(0);
  d.T = 400;
  expect(terkumpul(d).reduce((s, v) => s + v, 0)).toBeCloseTo(0.65, 9);
  expect(volumeDistilat(d)).toBeCloseTo(65, 6);
});
test("Rf = jarak zat / jarak pelarut", () => {
  expect(rf(3.2, 8)).toBeCloseTo(0.4, 10);
  expect(rf(0, 0)).toBe(0);
  expect(jarakZat(0.55, 6)).toBeCloseTo(3.3, 10);
  expect(rf(jarakZat(0.28, 7.5), 7.5)).toBeCloseTo(0.28, 10);
});
test("filtrasi dan penguapan", () => {
  expect(tertahan(100, 20)).toBe(true);
  expect(tertahan(10, 20)).toBe(false);
  expect(tertahan(0.001, 2)).toBe(false);
  expect(penguapan(10, 50, 0).kristal).toBe(0);
  expect(penguapan(10, 50, 1).kristal).toBeCloseTo(10, 9);
  expect(penguapan(10, 50, 0.3).kristal).toBe(0);
  expect(penguapan(10, 50, 0.7).kristal).toBeGreaterThan(0);
});
