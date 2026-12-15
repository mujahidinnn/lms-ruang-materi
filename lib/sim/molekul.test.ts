import { expect, test } from "vitest";
import { RESEP, VALENSI, jenisMolekul, mr, rakit, saran, subskrip, umpanBalik } from "./molekul";

const resep = (id: string) => RESEP.find((r) => r.id === id)!;

test("Mr dari Ar", () => {
  expect(mr({ H: 2, O: 1 })).toBeCloseTo(18.015, 3);
  expect(mr({ C: 1, O: 2 })).toBeCloseTo(44.009, 3);
  expect(mr({ Na: 1, Cl: 1 })).toBeCloseTo(58.44, 2);
  expect(mr({ N: 1, H: 3 })).toBeCloseTo(17.031, 3);
  expect(mr({ C: 1, H: 4 })).toBeCloseTo(16.043, 3);
});

test("resep kovalen memenuhi valensi dan jumlah atomnya konsisten", () => {
  for (const r of RESEP) {
    const hit: Record<string, number> = {};
    r.posisi.forEach((p) => (hit[p.s] = (hit[p.s] ?? 0) + 1));
    expect(hit, r.id).toEqual(r.atom);
    if (!r.ikatan.length) continue;
    const used = r.posisi.map(() => 0);
    for (const [i, j, o] of r.ikatan) { used[i] += o; used[j] += o; }
    r.posisi.forEach((p, i) => expect(used[i], `${r.id} ${p.s}`).toBe(VALENSI[p.s]));
  }
});

test("jenis ikatan", () => {
  expect(jenisMolekul(resep("nacl"))).toBe("Ionik");
  expect(jenisMolekul(resep("h2o"))).toBe("Kovalen polar");
  expect(jenisMolekul(resep("o2"))).toBe("Kovalen nonpolar (rangkap dua)");
  expect(jenisMolekul(resep("n2"))).toBe("Kovalen nonpolar (rangkap tiga)");
  expect(jenisMolekul(resep("co2"))).toBe("Kovalen polar (rangkap dua)");
  expect(resep("h2o").bentuk).toContain("104,5");
});

test("rakit: kenali molekul dari multiset atom", () => {
  expect(rakit({ H: 2, O: 1 }).molekul.map((m) => m.id)).toEqual(["h2o"]);
  expect(rakit({ O: 2, C: 1 }).molekul.map((m) => m.id)).toEqual(["co2"]);
  expect(rakit({ Na: 1, Cl: 1 }).molekul.map((m) => m.id)).toEqual(["nacl"]);
  expect(rakit({ C: 1, H: 4 }).molekul.map((m) => m.id)).toEqual(["ch4"]);
  expect(rakit({ N: 1, H: 3 }).molekul.map((m) => m.id)).toEqual(["nh3"]);
  expect(rakit({ O: 2 }).molekul.map((m) => m.id)).toEqual(["o2"]);
  expect(rakit({ N: 2 }).molekul.map((m) => m.id)).toEqual(["n2"]);
  const dua = rakit({ H: 4, O: 2 });
  expect(dua.molekul.map((m) => m.id)).toEqual(["h2o", "h2o"]);
  expect(rakit({ H: 1, O: 1 })).toMatchObject({ molekul: [], bebas: { H: 1, O: 1 } });
  expect(rakit({ C: 1 }).bebas).toEqual({ C: 1 });
});

test("saran & umpan balik", () => {
  expect(saran({ O: 1, H: 1 })).toMatchObject({ resep: { id: "h2o" }, tambah: { H: 1 } });
  expect(saran({ Na: 2 })).toBeNull();
  expect(umpanBalik({ H: 2, O: 1 }).nada).toBe("good");
  expect(umpanBalik({ H: 1, O: 1 }).teks).toContain("1 H");
  expect(umpanBalik({}).nada).toBe("info");
  expect(subskrip("H2O")).toBe("H₂O");
});
