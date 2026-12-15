import { expect, test } from "vitest";
import { arahFluks, fluksMagnet, fluksPutar, fmtV, ggl, jarum, kejar } from "./induksi";

test("ε = −N ΔΦ/Δt: N=100, ΔΦ=2 mWb, Δt=0,1 s -> 2 V", () => {
  expect(Math.abs(ggl(100, 2e-3, 0.1))).toBeCloseTo(2, 10);
  expect(ggl(100, 2e-3, 0.1)).toBeLessThan(0); // fluks naik -> ε negatif (Lenz)
  expect(ggl(100, -2e-3, 0.1)).toBeCloseTo(2, 10); // fluks turun -> arah berbalik
  expect(ggl(100, 0, 0.1)).toBeCloseTo(0, 12);
});

test("fluks maksimum di pusat dan simetris, turun jauh", () => {
  expect(fluksMagnet(0, 1)).toBeCloseTo(2e-3, 12);
  expect(fluksMagnet(0.1, 3)).toBeCloseTo(fluksMagnet(-0.1, 3), 15);
  expect(fluksMagnet(0.2, 1)).toBeLessThan(fluksMagnet(0.05, 1) / 20);
  expect(fluksMagnet(0, 2)).toBeCloseTo(2 * fluksMagnet(0, 1), 12);
});

test("magnet masuk lalu keluar: ε berbalik tanda; diam: nol", () => {
  const dt = 1 / 60, v = 0.3;
  const eps = (x: number, u: number) => ggl(100, fluksMagnet(x + u * dt, 1) - fluksMagnet(x, 1), dt);
  const masuk = eps(-0.1, v), keluar = eps(0.1 - v * dt, v);
  expect(masuk).toBeLessThan(0);
  expect(keluar).toBeGreaterThan(0);
  expect(masuk).toBeCloseTo(-keluar, 2);
  expect(eps(0.05, 0)).toBeCloseTo(0, 12);
  expect(arahFluks(masuk)).toBe("naik");
  expect(arahFluks(keluar)).toBe("turun");
  expect(arahFluks(0)).toBe("diam");
});

test("kumparan diputar: ε puncak = N B A ω", () => {
  const N = 100, w = 2 * Math.PI, dt = 1e-5;
  let maks = 0;
  for (let t = 0; t < 1; t += 1e-3) maks = Math.max(maks, Math.abs(ggl(N, fluksPutar(w * (t + dt), 1) - fluksPutar(w * t, 1), dt)));
  expect(maks).toBeCloseTo(N * 0.1 * 0.02 * w, 2);
});

test("pelacak dan format", () => {
  expect(kejar(0, 1, 10)).toBeCloseTo(1, 10);
  expect(kejar(0, 1, 0)).toBe(0);
  expect(jarum(100)).toBeCloseTo(1, 10);
  expect(fmtV(2)).toBe("2,00 V");
  expect(fmtV(-0.052)).toBe("−52 mV");
});
