import { expect, test } from "vitest";
import { atomUnsur, kulit, muatan, muatanTeks, nomorMassa, rapikan, status, umpanBalik } from "./atom";

test("Na+ punya 10 elektron, kulit 2,8", () => {
  const na = { ...atomUnsur(11), e: 10 };
  expect(na.e).toBe(10);
  expect(muatan(na)).toBe(1);
  expect(kulit(na)).toEqual([2, 8]);
  expect(status(na).jenis).toBe("kation");
  expect(muatanTeks(1)).toBe("+");
});

test("Cl- punya 18 elektron", () => {
  const cl = { ...atomUnsur(17), e: 18 };
  expect(muatan(cl)).toBe(-1);
  expect(kulit(cl)).toEqual([2, 8, 8]);
  expect(status(cl).jenis).toBe("anion");
  expect(muatanTeks(-1)).toBe("−");
  expect(muatanTeks(2)).toBe("2+");
});

test("isotop C-14 memiliki 8 neutron", () => {
  const c = atomUnsur(6);
  expect(c).toEqual({ p: 6, n: 6, e: 6 });
  expect(status(c).isotop).toBe("umum");
  const c14 = { ...c, n: 8 };
  expect(nomorMassa(c14)).toBe(14);
  expect(status(c14)).toMatchObject({ isotop: "lain", nuklida: "karbon-14", massa: 14 });
});

test("atom netral dan batas", () => {
  expect(status(atomUnsur(26))).toMatchObject({ jenis: "netral", simbol: "Fe", massa: 56 });
  expect(atomUnsur(1).n).toBe(0);
  expect(rapikan({ p: 0, n: -1, e: 500 })).toEqual({ p: 1, n: 0, e: 118 });
  expect(umpanBalik({ ...atomUnsur(11), e: 10 })).toContain("kation Na+");
  expect(kulit({ p: 3, n: 4, e: 0 })).toEqual([]);
});
