import { expect, test } from "vitest";
import { KATEGORI, UNSUR, arDari, unsurSimbol, unsurZ } from "./kimia-data";

test("118 unsur berurutan dengan lambang unik", () => {
  expect(UNSUR).toHaveLength(118);
  expect(new Set(UNSUR.map((u) => u.simbol)).size).toBe(118);
  UNSUR.forEach((u, i) => expect(u.z).toBe(i + 1));
});

test("nilai pasti", () => {
  const au = unsurZ(79);
  expect([au.simbol, au.nama, au.ar.toFixed(2)]).toEqual(["Au", "Emas", "196.97"]);
  expect(unsurZ(8).ar).toBeCloseTo(15.999, 3);
  expect(unsurSimbol("Fe")).toMatchObject({ z: 26, nama: "Besi", golongan: 8, periode: 4, blok: "d", kategori: "transisi" });
  expect(unsurSimbol("Na")).toMatchObject({ nama: "Natrium", golongan: 1, kategori: "alkali", wujud: "padat" });
  expect(unsurSimbol("K")!.nama).toBe("Kalium");
  expect(unsurSimbol("Ag")!.nama).toBe("Perak");
  expect(unsurSimbol("Hg")).toMatchObject({ nama: "Raksa", wujud: "cair" });
  expect(unsurSimbol("Br")!.wujud).toBe("cair");
  expect(unsurSimbol("Cl")).toMatchObject({ golongan: 17, kategori: "halogen", en: 3.16, wujud: "gas" });
  expect(unsurSimbol("He")).toMatchObject({ golongan: 18, blok: "s", kategori: "gas-mulia" });
  expect(unsurSimbol("Al")).toMatchObject({ golongan: 13, periode: 3, blok: "p" });
  expect(unsurSimbol("Ga")).toMatchObject({ golongan: 13, periode: 4 });
  expect(unsurSimbol("Hf")).toMatchObject({ golongan: 4, periode: 6 });
  expect(unsurSimbol("Og")).toMatchObject({ golongan: 18, periode: 7 });
  expect(unsurSimbol("La")!.golongan).toBeNull();
  expect(arDari("H")).toBeCloseTo(1.008, 3);
  expect(() => arDari("Xx")).toThrow();
});

test("jumlah per kategori", () => {
  const n = (k: string) => UNSUR.filter((u) => u.kategori === k).length;
  expect(KATEGORI.map((k) => n(k.id))).toEqual([6, 6, 38, 11, 7, 7, 6, 7, 15, 15]);
  expect(UNSUR.filter((u) => u.wujud === "gas")).toHaveLength(11);
  expect(UNSUR.filter((u) => u.en === null).map((u) => u.simbol)).toContain("Ne");
});
