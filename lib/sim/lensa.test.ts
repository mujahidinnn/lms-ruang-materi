import { expect, test } from "vitest";
import { bayangan, sinar, signedF } from "./lensa";

test("lensa cembung f=10", () => {
  expect(bayangan(10, 30)).toMatchObject({ sp: 15, m: -0.5, nyata: true, tegak: false, ukuran: "diperkecil" });
  expect(bayangan(10, 20)).toMatchObject({ sp: 20, m: -1, ukuran: "sama besar" });
  expect(bayangan(10, 15)).toMatchObject({ sp: 30, m: -2, ukuran: "diperbesar" });
  expect(bayangan(10, 5)).toMatchObject({ sp: -10, m: 2, nyata: false, tegak: true, ukuran: "diperbesar" });
  expect(bayangan(10, 10)).toEqual({ inf: true });
});

test("lensa cekung dan cermin cembung (f negatif)", () => {
  const b = bayangan(-10, 30);
  if (b.inf) throw new Error();
  expect(b.sp).toBeCloseTo(-7.5);
  expect(b.m).toBeCloseTo(0.25);
  expect(b.nyata).toBe(false);
  expect(signedF("cermin-cembung", 10)).toBe(-10);
  expect(signedF("cermin-cekung", 10)).toBe(10);
});

test("sinar istimewa lewat ujung bayangan", () => {
  const cek = (j: "lensa-cembung" | "cermin-cekung" | "lensa-cekung" | "cermin-cembung", f: number, s: number) => {
    const b = bayangan(f, s);
    if (b.inf) throw new Error();
    const xi = j.startsWith("cermin") ? -b.sp : b.sp;
    const yi = b.m * 5;
    const r = sinar(j, f, s, 5);
    expect(r).toHaveLength(3);
    for (const q of r) {
      const t = (xi - q.p[0]) / q.out[0];
      expect(q.p[1] + t * q.out[1]).toBeCloseTo(yi, 6);
    }
  };
  cek("lensa-cembung", 10, 30);
  cek("lensa-cembung", 10, 5);
  cek("lensa-cekung", -10, 30);
  cek("cermin-cekung", 10, 30);
  cek("cermin-cekung", 10, 4);
  cek("cermin-cembung", -10, 25);
  expect(sinar("lensa-cembung", 10, 10, 5)).toHaveLength(2);
});
