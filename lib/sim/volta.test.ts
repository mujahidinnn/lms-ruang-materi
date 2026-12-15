import { expect, test } from "vitest";
import { ELEKTRODA, sel } from "./volta";

test("potensial reduksi standar benar", () => {
  const E = Object.fromEntries(ELEKTRODA.map((e) => [e.id, e.E0]));
  expect(E).toEqual({ Zn: -0.76, Cu: 0.34, Ag: 0.8, Fe: -0.44, Mg: -2.37, Pb: -0.13, Al: -1.66, Ni: -0.25 });
});

test("Zn-Cu 1,10 V, anoda Zn, notasi dan setengah reaksi", () => {
  const s = sel("Cu", "Zn")!; // urutan input tidak berpengaruh
  expect(s.E0).toBeCloseTo(1.1, 10);
  expect(s.anoda.id).toBe("Zn");
  expect(s.katoda.id).toBe("Cu");
  expect(s.notasi).toBe("Zn | Zn²⁺ || Cu²⁺ | Cu");
  expect(s.setengahAnoda).toBe("Zn → Zn²⁺ + 2 e⁻");
  expect(s.setengahKatoda).toBe("Cu²⁺ + 2 e⁻ → Cu");
  expect(s.E).toBeCloseTo(1.1, 10); // 1 M: Nernst = standar
});

test("Cu-Ag 0,46 V; Mg-Ag 3,17 V", () => {
  expect(sel("Cu", "Ag")!.E0).toBeCloseTo(0.46, 10);
  expect(sel("Ag", "Mg")!.E0).toBeCloseTo(3.17, 10);
  expect(sel("Cu", "Ag")!.anoda.id).toBe("Cu");
});

test("Al-Cu: n = 6, 2 Al + 3 Cu²⁺", () => {
  const s = sel("Al", "Cu")!;
  expect(s.n).toBe(6);
  expect(s.E0).toBeCloseTo(2.0, 10);
  expect(s.total).toBe("2 Al + 3 Cu²⁺ → 2 Al³⁺ + 3 Cu");
  expect(s.setengahAnoda).toBe("2 Al → 2 Al³⁺ + 6 e⁻");
  expect(s.setengahKatoda).toBe("3 Cu²⁺ + 6 e⁻ → 3 Cu");
});

test("Nernst: [Zn²⁺] 0,1 M dan [Cu²⁺] 1 M -> 1,1296 V; Ag-Cu dengan Ag+ 0,01 M turun", () => {
  expect(sel("Zn", "Cu", 0.1, 1)!.E).toBeCloseTo(1.1 + 0.0296, 4);
  expect(sel("Zn", "Cu", 1, 0.1)!.E).toBeCloseTo(1.1 - 0.0296, 4);
  expect(sel("Cu", "Ag", 1, 0.01)!.E).toBeCloseTo(0.46 - (0.0592 / 2) * Math.log10(1 / 0.01 ** 2), 6);
});

test("logam sama -> null", () => expect(sel("Zn", "Zn")).toBeNull());
