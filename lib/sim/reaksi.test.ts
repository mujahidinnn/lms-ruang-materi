import { expect, test } from "vitest";
import { SOAL, massaSisi, neraca, parseRumus, selesaikan, setara, umpanBalik } from "./reaksi";

test("parser rumus", () => {
  expect(parseRumus("H2O")).toEqual({ H: 2, O: 1 });
  expect(parseRumus("Ca(OH)2")).toEqual({ Ca: 1, O: 2, H: 2 });
  expect(parseRumus("Ca3(PO4)2")).toEqual({ Ca: 3, P: 2, O: 8 });
  expect(parseRumus("Al2(SO4)3")).toEqual({ Al: 2, S: 3, O: 12 });
  expect(parseRumus("K4(Fe(CN)6)")).toEqual({ K: 4, Fe: 1, C: 6, N: 6 });
  expect(parseRumus("NaCl")).toEqual({ Na: 1, Cl: 1 });
  for (const bad of ["", "h2o", "(OH", "OH)", "Xx2", "2H"]) expect(() => parseRumus(bad), bad).toThrow();
});

test("penyetara otomatis untuk semua soal: setara dan massa kiri = kanan", () => {
  const harapan: Record<string, number[]> = {
    air: [2, 1, 2], karat: [4, 3, 2], propana: [1, 5, 3, 4], amonia: [1, 3, 2], metana: [1, 2, 1, 2],
    aluminium: [2, 6, 2, 3], natrium: [2, 2, 2, 1], kalsium: [3, 2, 1, 6], kalium: [2, 2, 3], etana: [2, 7, 4, 6],
  };
  for (const s of SOAL) {
    const k = selesaikan(s.kiri, s.kanan)!;
    expect(k, s.id).toEqual(harapan[s.id]);
    const kk = k.slice(0, s.kiri.length), kn = k.slice(s.kiri.length);
    expect(setara(s.kiri, s.kanan, kk, kn), s.id).toBe(true);
    expect(massaSisi(s.kiri, kk)).toBeCloseTo(massaSisi(s.kanan, kn), 6);
  }
});

test("neraca dan deteksi tak setara", () => {
  expect(neraca(["H2", "O2"], [1, 1])).toEqual({ H: 2, O: 2 });
  expect(setara(["H2", "O2"], ["H2O"], [1, 1], [1])).toBe(false);
  expect(setara(["H2", "O2"], ["H2O"], [2, 1], [2])).toBe(true);
  expect(setara(["H2", "O2"], ["H2O"], [4, 2], [4])).toBe(true);
});

test("kasus tak bisa disetarakan", () => {
  expect(selesaikan(["H2"], ["O2"])).toBeNull();
  expect(selesaikan(["H2", "O2", "N2"], ["H2O"])).toBeNull(); // N tak punya pasangan
  expect(selesaikan(["H2", "O2"], ["H2O", "H2O2"])).toBeNull(); // dua derajat bebas: ambigu
});

test("umpan balik", () => {
  const air = SOAL[0];
  expect(umpanBalik(air, [1, 1], [1]).nada).toBe("hot");
  expect(umpanBalik(air, [2, 1], [2]).nada).toBe("good");
  expect(umpanBalik(air, [4, 2], [4]).teks).toContain("disederhanakan");
  expect(umpanBalik(air, [0, 1], [1]).nada).toBe("info");
});
