import { expect, test } from "vitest";
import { MOLEKUL, analisis, bebasLigan, bebasPusat, geometri } from "./vsepr";

const get = (id: string) => analisis(MOLEKUL.find((m) => m.id === id)!);

test("geometri dari ligan + PEB", () => {
  expect(geometri(2, 0)).toMatchObject({ domain: 2, bentuk: "Linear", sudut: "180°", axe: "AX2" });
  expect(geometri(3, 0)).toMatchObject({ bentuk: "Segitiga planar", sudut: "120°" });
  expect(geometri(2, 2)).toMatchObject({ domain: 4, bentuk: "Bengkok", sudut: "104,5°", axe: "AX2E2" });
  expect(geometri(3, 1)).toMatchObject({ bentukDomain: "Tetrahedral", bentuk: "Piramida segitiga", sudut: "107°", axe: "AX3E" });
  expect(geometri(4, 0).sudut).toBe("109,5°");
  expect(geometri(4, 1).bentuk).toBe("Jungkat-jungkit (see-saw)");
  expect(geometri(3, 2).bentuk).toBe("Bentuk T");
  expect(geometri(2, 3).bentuk).toBe("Linear");
  expect(geometri(6, 0).sudut).toBe("90°");
  expect(geometri(4, 2).bentuk).toBe("Segiempat planar");
  expect(() => geometri(7, 0)).toThrow();
});

test("molekul: bentuk, domain, PEB, polaritas benar", () => {
  const harap: Record<string, [number, number, string, boolean]> = {
    h2o: [4, 2, "Bengkok", true], co2: [2, 0, "Linear", false], nh3: [4, 1, "Piramida segitiga", true],
    ch4: [4, 0, "Tetrahedral", false], bf3: [3, 0, "Segitiga planar", false], so2: [3, 1, "Bengkok", true],
    hcn: [2, 0, "Linear", true], sf4: [5, 1, "Jungkat-jungkit (see-saw)", true], clf3: [5, 2, "Bentuk T", true],
    xef2: [5, 3, "Linear", false], pcl5: [5, 0, "Bipiramida segitiga", false], sf6: [6, 0, "Oktahedral", false],
    xef4: [6, 2, "Segiempat planar", false], becl2: [2, 0, "Linear", false],
  };
  for (const m of MOLEKUL) {
    const a = analisis(m), [d, e, bentuk, polar] = harap[m.id];
    expect([m.id, a.geo.domain, bebasPusat(m), a.geo.bentuk, a.polar]).toEqual([m.id, d, e, bentuk, polar]);
  }
});

test("pasangan bebas ligan memenuhi oktet", () => {
  expect(bebasLigan({ s: "F", orde: 1 })).toBe(3);
  expect(bebasLigan({ s: "O", orde: 2 })).toBe(2);
  expect(bebasLigan({ s: "N", orde: 3 })).toBe(1);
  expect(bebasLigan({ s: "H", orde: 1 })).toBe(0);
});

test("arah dipol: H2O dan NH3 ke sisi PEB (O/N), SO2 ke sisi ligan, nonpolar null", () => {
  expect(get("h2o").dipol!.y).toBeGreaterThan(0.9);
  expect(get("so2").dipol!.y).toBeLessThan(-0.9);
  expect(get("nh3").dipol!.y).toBeGreaterThan(0.9);
  expect(get("co2").dipol).toBeNull();
  expect(get("hcn").dipol!.x).toBeGreaterThan(0.9); // ke N (kanan)
});
