import { expect, test } from "vitest";
import { UNSUR, unsurSimbol } from "./kimia-data";
import { cocok, elektronPerKulit, elektronValensi, hitung, kegunaan, konfigurasi, konfigurasiTeks, selDari } from "./tabel-periodik";

test("Aufbau dasar", () => {
  expect(konfigurasiTeks(1)).toBe("1s1");
  expect(konfigurasiTeks(11)).toBe("[Ne] 3s1");
  expect(konfigurasiTeks(17)).toBe("[Ne] 3s2 3p5");
  expect(konfigurasiTeks(26)).toBe("[Ar] 4s2 3d6");
  expect(konfigurasiTeks(26, false)).toBe("1s2 2s2 2p6 3s2 3p6 4s2 3d6");
  expect(konfigurasiTeks(10)).toBe("[He] 2s2 2p6");
  expect(konfigurasiTeks(86)).toBe("[Xe] 6s2 4f14 5d10 6p6");
});

test("pengecualian Cr, Cu, Pd, Ag, Au, La, Lr", () => {
  expect(konfigurasiTeks(24)).toBe("[Ar] 4s1 3d5");
  expect(konfigurasiTeks(29)).toBe("[Ar] 4s1 3d10");
  expect(konfigurasiTeks(46)).toBe("[Kr] 4d10");
  expect(konfigurasiTeks(47)).toBe("[Kr] 5s1 4d10");
  expect(konfigurasiTeks(79)).toBe("[Xe] 6s1 4f14 5d10");
  expect(konfigurasiTeks(57)).toBe("[Xe] 6s2 5d1");
  expect(konfigurasiTeks(103)).toBe("[Rn] 7s2 5f14 7p1");
});

test("jumlah elektron sama dengan nomor atom untuk semua unsur", () => {
  for (const u of UNSUR) {
    expect(konfigurasi(u.z).reduce((a, s) => a + s.e, 0), u.simbol).toBe(u.z);
    expect(elektronPerKulit(u.z).reduce((a, b) => a + b, 0)).toBe(u.z);
  }
});

test("kulit & valensi", () => {
  expect(elektronPerKulit(11)).toEqual([2, 8, 1]);
  expect(elektronPerKulit(18)).toEqual([2, 8, 8]);
  expect(elektronPerKulit(26)).toEqual([2, 8, 14, 2]);
  expect([1, 2, 8, 11, 17].map(elektronValensi)).toEqual([1, 2, 6, 1, 7]);
});

test("tata letak 18 kolom, lantanida di baris bawah", () => {
  const s = (x: string) => selDari(unsurSimbol(x)!);
  expect(s("H")).toEqual({ baris: 1, kolom: 1 });
  expect(s("He")).toEqual({ baris: 1, kolom: 18 });
  expect(s("Fe")).toEqual({ baris: 4, kolom: 8 });
  expect(s("La")).toEqual({ baris: 9, kolom: 3 });
  expect(s("Lu")).toEqual({ baris: 9, kolom: 17 });
  expect(s("Lr")).toEqual({ baris: 10, kolom: 17 });
  const kunci = new Set(UNSUR.map((u) => JSON.stringify(selDari(u))));
  expect(kunci.size).toBe(118);
});

test("filter dan cari", () => {
  const f = { kategori: null, wujud: null, q: "" } as const;
  expect(hitung(f)).toBe(118);
  expect(hitung({ ...f, wujud: "cair" })).toBe(2);
  expect(hitung({ ...f, kategori: "halogen" })).toBe(6);
  expect(cocok(unsurSimbol("Na")!, { ...f, q: "natr" })).toBe(true);
  expect(cocok(unsurSimbol("Na")!, { ...f, q: "NA" })).toBe(true);
  expect(cocok(unsurSimbol("N")!, { ...f, q: "na" })).toBe(false);
  expect(cocok(unsurSimbol("Au")!, { ...f, q: "79" })).toBe(true);
  expect(UNSUR.every((u) => kegunaan(u).length > 10)).toBe(true);
});
