import { expect, test } from "vitest";
import { PRESETS, beatHz, kondisi, speed, total, y } from "./gelombang";
import { num } from "./angka";

test("v = f·λ dan y(x,t)", () => {
  expect(speed({ a: 1, f: 2, lam: 3, phi: 0 })).toBe(6);
  expect(y({ a: 2, f: 1, lam: 4, phi: 0 }, 1, 0)).toBeCloseTo(2);
  expect(y({ a: 2, f: 1, lam: 4, phi: 0 }, 0, 0.25)).toBeCloseTo(-2); // bergerak ke +x
});

test("konstruktif dan destruktif", () => {
  const [a, b] = PRESETS.konstruktif;
  expect(kondisi(a, b)).toEqual({ jenis: "konstruktif", amp: 2 });
  expect(total(a, b, 1, 0)).toBeCloseTo(2);
  const [c, d] = PRESETS.destruktif;
  const k = kondisi(c, d);
  expect(k.jenis).toBe("destruktif");
  expect(k.amp).toBeCloseTo(0);
  expect(total(c, d, 0.7, 0.3)).toBeCloseTo(0);
  expect(kondisi({ ...a, a: 1 }, { ...a, a: 0.5, phi: 90 }).amp).toBeCloseTo(Math.sqrt(1.25));
  expect(kondisi(a, { ...a, phi: 90 }).jenis).toBe("sebagian");
  expect(kondisi(a, { ...a, phi: 355 }).jenis).toBe("konstruktif");
});

test("layangan", () => {
  const [a, b] = PRESETS.layangan;
  expect(beatHz(a, b)).toBeCloseTo(0.3);
  expect(speed(a)).toBeCloseTo(speed(b));
  expect(kondisi(a, b).jenis).toBe("layangan");
  expect(kondisi(a, { ...b, f: 2.5 }).jenis).toBe("campuran");
});

test("num", () => {
  expect(num(1.5, 1)).toBe("1,5");
  expect(num(-0.001, 2)).toBe("0,00");
  expect(num(-2, 0)).toBe("−2");
});
