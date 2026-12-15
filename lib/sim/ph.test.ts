import { expect, test } from "vitest";
import { SAMPEL, encer, hidroksida, hidronium, lakmus, poh, sifat, warnaUniversal } from "./ph";

test("hubungan pH, pOH, [H+], [OH-]", () => {
  expect(poh(2)).toBe(12);
  expect(hidronium(3)).toBeCloseTo(1e-3, 12);
  expect(hidroksida(3)).toBeCloseTo(1e-11, 20);
  expect(hidronium(7) * hidroksida(7)).toBeCloseTo(1e-14, 24);
});

test("sampel, sifat, lakmus", () => {
  expect(SAMPEL).toHaveLength(9);
  expect(SAMPEL.find((s) => s.id === "darah")!.ph).toBe(7.4);
  expect(sifat(2)).toBe("asam");
  expect(sifat(7)).toBe("netral");
  expect(sifat(12.5)).toBe("basa");
  expect([lakmus(2), lakmus(7), lakmus(11)]).toEqual(["merah", "ungu", "biru"]);
  expect(warnaUniversal(0)).toBe("rgb(225,29,46)");
  expect(warnaUniversal(14)).toBe("rgb(150,50,160)");
});

test("pengenceran asam kuat: naik 1 tiap 10x, tapi tidak melewati 7", () => {
  expect(encer(1, 0, "asam").ph).toBeCloseTo(0, 6);
  expect(encer(1, 3, "asam").ph).toBeCloseTo(3, 4);
  expect(encer(1, 8, "asam").naif).toBeCloseTo(8, 6);
  expect(encer(1, 8, "asam").ph).toBeCloseTo(6.98, 2);
  expect(encer(1, 12, "asam").ph).toBeLessThan(7);
  expect(encer(1, 8, "basa").ph).toBeCloseTo(7.02, 2);
});
