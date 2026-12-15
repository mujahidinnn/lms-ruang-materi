import { expect, test } from "vitest";
import { MAKS, TANTANGAN, hitung, inersia, langkah, pusatMassa, seimbang, sudutSetimbang, torsi } from "./torsi";

test("τ = F·d: 2 kg di 1,5 m = 29,4 N·m", () => {
  expect(torsi(2, 1.5)).toBeCloseTo(29.4, 10);
});

test("seimbang bila m1·d1 = m2·d2", () => {
  const h = hitung([{ m: 3, x: -2 }, { m: 4, x: 1.5 }]);
  expect(h.kiri).toBeCloseTo(58.8, 8);
  expect(h.kanan).toBeCloseTo(58.8, 8);
  expect(seimbang(h.bersih)).toBe(true);
  expect(hitung([{ m: 3, x: -2 }, { m: 4, x: 1 }]).bersih).toBeCloseTo(-19.6, 8);
});

test("tantangan punya jawaban seimbang", () => {
  for (const t of TANTANGAN) {
    expect(seimbang(hitung([t.tetap, { m: t.diberi, x: t.jawab }]).bersih)).toBe(true);
    expect(Math.abs(t.jawab)).toBeLessThanOrEqual(2);
  }
});

test("pusat massa dan papan dihitung bila tumpu digeser", () => {
  const b = [{ m: 4, x: 1 }];
  expect(pusatMassa(b)).toBeCloseTo(0.5, 10);
  expect(seimbang(hitung(b, 0.5, true).bersih)).toBe(true);
  expect(seimbang(hitung(b, 0, true).bersih)).toBe(false);
});

test("papan miring menuju setimbang dan diam (redaman)", () => {
  const b = [{ m: 1, x: 0.3 }];
  const net = hitung(b).bersih, I = inersia(b);
  let s = { th: 0, w: 0 };
  for (let i = 0; i < 60 * 8; i++) s = langkah(s, net, I, 1 / 60);
  expect(s.th).toBeCloseTo(sudutSetimbang(net), 1);
  expect(net * Math.cos(s.th)).toBeCloseTo(30 * s.th, 3);
  expect(Math.abs(s.w)).toBeLessThan(1e-3);
  s = { th: 0, w: 0 };
  const berat = hitung([{ m: 10, x: 2 }]).bersih;
  for (let i = 0; i < 600; i++) s = langkah(s, berat, 12, 1 / 60);
  expect(s.th).toBeCloseTo(MAKS, 10);
});
