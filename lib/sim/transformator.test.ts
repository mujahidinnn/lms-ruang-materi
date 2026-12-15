import { expect, test } from "vitest";
import { lineLoss, trafo, wave } from "./transformator";

test("ideal: 220 V, 1000:100 lilitan, 10 Ω", () => {
  const t = trafo(220, 1000, 100, 10);
  expect(t.vs).toBeCloseTo(22, 9);
  expect(t.is).toBeCloseTo(2.2, 9);
  expect(t.pout).toBeCloseTo(48.4, 9);
  expect(t.ip).toBeCloseTo(0.22, 9); // Is/Ip = Np/Ns = 10
  expect(t.pin).toBeCloseTo(t.pout, 9);
  expect(t.kind).toBe("step-down");
});

test("efisiensi 90%: Pin = Pout/0,9, rugi 10% dari Pin", () => {
  const t = trafo(220, 100, 200, 100, 0.9);
  expect(t.vs).toBeCloseTo(440, 9);
  expect(t.pout).toBeCloseTo(1936, 6);
  expect(t.pin).toBeCloseTo(2151.111, 2);
  expect(t.loss / t.pin).toBeCloseTo(0.1, 9);
  expect(t.kind).toBe("step-up");
});

test("gelombang: puncak √2·Vrms", () => {
  expect(wave(220, 0.005)).toBeCloseTo(311.127, 2);
});

test("transmisi 1 MW lewat kabel 5 Ω: 10 kV rugi 50 kW, 500 kV rugi 20 W", () => {
  expect(lineLoss(1e6, 1e4, 5)).toBeCloseTo(50000, 6);
  expect(lineLoss(1e6, 5e5, 5)).toBeCloseTo(20, 6);
});
