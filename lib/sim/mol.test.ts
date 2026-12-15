import { expect, test } from "vitest";
import { NA, analisis, konversi, vMolar } from "./mol";

test("Mr dari komposisi", () => {
  const a = analisis("H2O");
  expect(a.ok && a.mr).toBeCloseTo(18.015, 3);
  expect(a.ok && a.atom.map((x) => `${x[0]}${x[1]}`)).toEqual(["H2", "O1"]);
  const c = analisis("Ca(OH)2");
  expect(c.ok && c.mr).toBeCloseTo(74.092, 2);
  const g = analisis("C6H12O6");
  expect(g.ok && g.mr).toBeCloseTo(180.156, 2);
  const s = analisis("NaCl");
  expect(s.ok && s.mr).toBeCloseTo(58.443, 2);
});

test("galat ramah", () => {
  for (const x of ["", "nacl", "Ca(OH", "Xx2", "H2O)"]) {
    const r = analisis(x);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.galat.length).toBeGreaterThan(10);
  }
});

test("18 g H2O = 0,999 mol; NA", () => {
  const mr = 18.015;
  const v = konversi("massa", 18, mr, "STP");
  expect(v.mol).toBeCloseTo(0.999, 3);
  expect(v.partikel / NA).toBeCloseTo(v.mol, 12);
  expect(konversi("partikel", NA, mr, "STP").mol).toBeCloseTo(1, 12);
  expect(konversi("mol", 2, mr, "STP").massa).toBeCloseTo(36.03, 6);
});

test("volume gas STP dan RTP", () => {
  expect(vMolar("STP")).toBeCloseTo(22.414, 3);
  expect(vMolar("RTP")).toBeCloseTo(24.465, 3);
  expect(konversi("mol", 1, 44, "STP").volume).toBeCloseTo(22.414, 3);
  expect(konversi("volume", 24.465, 44, "RTP").mol).toBeCloseTo(1, 3);
});
