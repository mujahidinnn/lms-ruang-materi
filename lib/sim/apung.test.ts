import { expect, test } from "vitest";
import { DEPTH, buoyancy, fraction, hydrostatic, sisi, state, stepBody, submerged, weight } from "./apung";

const settle = (rhoO: number, rhoF: number, y0 = -0.15, vol = 1000) => {
  const a = sisi(vol);
  let b = { y: y0, v: 0 };
  for (let i = 0; i < 240 * 20; i++) b = stepBody(b, a, rhoO, rhoF, 1 / 240);
  return { b, a };
};

test("kayu 600 di air tercelup 60%, es 917 -> 91,7%", () => {
  expect(fraction(600, 1000)).toBeCloseTo(0.6);
  expect(fraction(917, 1000)).toBeCloseTo(0.917);
  expect(fraction(7870, 1000)).toBe(1);
});

test("status", () => {
  expect(state(600, 1000)).toBe("mengapung");
  expect(state(1000, 1000)).toBe("melayang");
  expect(state(2700, 1000)).toBe("tenggelam");
  expect(state(7870, 13600)).toBe("mengapung"); // besi di raksa
});

test("gaya apung = berat saat mengapung (1 L kayu 600)", () => {
  const V = 1e-3;
  expect(weight(600, V)).toBeCloseTo(5.88, 2);
  expect(buoyancy(1000, V * 0.6)).toBeCloseTo(weight(600, V), 6);
});

test("tekanan hidrostatik ρgh: air 0,2 m = 1,96 kPa", () => {
  expect(hydrostatic(1000, 0.2)).toBeCloseTo(1960, 6);
  expect(hydrostatic(13600, 0.2) / 1e3).toBeCloseTo(26.656, 3);
});

test("simulasi menuju kesetimbangan", () => {
  const f = settle(600, 1000);
  expect(submerged(f.b.y, f.a) / f.a).toBeCloseTo(0.6, 2);
  const s = settle(2700, 1000);
  expect(s.b.y + s.a).toBeCloseTo(DEPTH, 6); // tenggelam sampai dasar
  const m = settle(1000, 1000, 0.05);
  expect(m.b.v).toBeCloseTo(0, 6);
  expect(m.b.y).toBeCloseTo(0.05, 3); // melayang di tempat
  const raksa = settle(7870, 13600);
  expect(submerged(raksa.b.y, raksa.a) / raksa.a).toBeCloseTo(7870 / 13600, 2);
});
