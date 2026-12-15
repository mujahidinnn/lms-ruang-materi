import { expect, test } from "vitest";
import { kecerahan, ohm, satuan, selesaikan } from "./rangkaian";

const base = { V: 10, R: [100, 200, 300] as [number, number, number], putus: [false, false, false] as [boolean, boolean, boolean], saklar: true };

test("seri 10 V: 100+200+300 Ω -> I = 16,67 mA", () => {
  const h = selesaikan({ ...base, topo: "seri" });
  expect(h.rTotal).toBe(600);
  expect(h.iTotal * 1000).toBeCloseTo(16.667, 2);
  expect(h.Vk[0] + h.Vk[1] + h.Vk[2]).toBeCloseTo(10, 10); // KVL
  expect(h.Vk[2]).toBeCloseTo(5, 10);
  expect(h.pTotal).toBeCloseTo(10 * h.iTotal, 10);
  expect(satuan(h.iTotal, "A")).toBe("16,67 mA");
});

test("3 resistor 100 Ω paralel = 33,33 Ω", () => {
  const h = selesaikan({ ...base, R: [100, 100, 100], topo: "paralel" });
  expect(h.rTotal).toBeCloseTo(33.333, 3);
  expect(h.iTotal).toBeCloseTo(0.3, 10);
  expect(h.I[0] + h.I[1] + h.I[2]).toBeCloseTo(h.iTotal, 12); // KCL
  expect(ohm(h.rTotal)).toBe("33,33 Ω");
});

test("campuran: 100 + (200 ∥ 300) = 220 Ω", () => {
  const h = selesaikan({ ...base, topo: "campuran" });
  expect(h.rTotal).toBeCloseTo(220, 10);
  expect(h.I[0]).toBeCloseTo(10 / 220, 10);
  expect(h.I[1] + h.I[2]).toBeCloseTo(h.I[0], 12);
  expect(h.Vk[0] + h.Vk[1]).toBeCloseTo(10, 10);
  expect(h.pTotal).toBeCloseTo(10 * h.iTotal, 10);
});

test("satu lampu putus: seri padam semua, paralel lain tetap menyala", () => {
  const s = selesaikan({ ...base, topo: "seri", putus: [false, true, false] });
  expect(s.iTotal).toBe(0);
  expect(s.P.every((p) => p === 0)).toBe(true);
  expect(s.Vk[1]).toBe(10);
  const p = selesaikan({ ...base, topo: "paralel", putus: [false, true, false] });
  expect(p.I[1]).toBe(0);
  expect(p.I[0]).toBeCloseTo(0.1, 10);
  expect(p.I[2]).toBeCloseTo(10 / 300, 10);
  expect(p.rTotal).toBeCloseTo(1 / (1 / 100 + 1 / 300), 10);
  const c = selesaikan({ ...base, topo: "campuran", putus: [false, true, false] });
  expect(c.rTotal).toBe(400);
  expect(c.I[2]).toBeCloseTo(0.025, 10);
});

test("saklar terbuka: tidak ada arus", () => {
  const h = selesaikan({ ...base, topo: "paralel", saklar: false });
  expect(h.iTotal).toBe(0);
  expect(h.pTotal).toBe(0);
});

test("kecerahan naik dengan daya dan jenuh", () => {
  expect(kecerahan(0)).toBe(0);
  expect(kecerahan(0.25)).toBeCloseTo(0.5, 10);
  expect(kecerahan(5)).toBe(1);
});
