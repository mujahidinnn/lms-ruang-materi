import { expect, test } from "vitest";
import { GUGUS, JENIS, MAKS_C, kondensasi, minC, mr, nama, rumusMolekul, totalH, varian } from "./hidrokarbon";
import { parseRumus } from "./reaksi";

test("nama alkana C1-C8", () => {
  const harap = ["metana", "etana", "propana", "butana", "pentana", "heksana", "heptana", "oktana"];
  harap.forEach((h, i) => expect(varian("alkana", i + 1)[0].nama).toBe(h));
});
test("nama alkena dan alkuna", () => {
  expect(varian("alkena", 2)[0].nama).toBe("etena");
  expect(varian("alkena", 3)[0].nama).toBe("propena");
  expect(varian("alkena", 4).map((v) => v.nama)).toEqual(["1-butena", "2-butena"]);
  expect(varian("alkena", 5).map((v) => v.nama)).toEqual(["1-pentena", "2-pentena"]);
  expect(varian("alkena", 8).map((v) => v.nama)).toEqual(["1-oktena", "2-oktena", "3-oktena", "4-oktena"]);
  expect(varian("alkuna", 2)[0].nama).toBe("etuna");
  expect(varian("alkuna", 3)[0].nama).toBe("propuna");
  expect(varian("alkuna", 4).map((v) => v.nama)).toEqual(["1-butuna", "2-butuna"]);
  expect(varian("alkuna", 6)[2].nama).toBe("3-heksuna");
});
test("rumus molekul CnH2n+2, CnH2n, CnH2n-2", () => {
  expect(rumusMolekul("alkana", 1)).toBe("CH4");
  expect(rumusMolekul("alkana", 4)).toBe("C4H10");
  expect(rumusMolekul("alkena", 2)).toBe("C2H4");
  expect(rumusMolekul("alkena", 8)).toBe("C8H16");
  expect(rumusMolekul("alkuna", 2)).toBe("C2H2");
  expect(rumusMolekul("alkuna", 5)).toBe("C5H8");
  expect(mr("alkana", 1)).toBeCloseTo(16.043, 2);
});
test("isomer C4 dan C5", () => {
  expect(varian("alkana", 4).map((v) => v.nama)).toEqual(["butana", "2-metilpropana"]);
  expect(varian("alkana", 4)[1].trivial).toBe("isobutana");
  expect(varian("alkana", 5).map((v) => v.nama)).toEqual(["pentana", "2-metilbutana", "2,2-dimetilpropana"]);
  expect(varian("alkana", 5).map((v) => v.trivial)).toEqual(["n-pentana", "isopentana", "neopentana"]);
  expect(varian("alkana", 6).map((v) => v.nama)).toEqual(["heksana", "2-metilpentana", "3-metilpentana", "2,2-dimetilbutana"]);
});
test("struktur kondensasi", () => {
  expect(kondensasi(varian("alkana", 4)[0].struktur)).toBe("CH₃–CH₂–CH₂–CH₃");
  expect(kondensasi(varian("alkana", 4)[1].struktur)).toBe("CH₃–CH(CH₃)–CH₃");
  expect(kondensasi(varian("alkana", 5)[2].struktur)).toBe("CH₃–C(CH₃)₂–CH₃");
  expect(kondensasi(varian("alkena", 4)[1].struktur)).toBe("CH₃–CH=CH–CH₃");
  expect(kondensasi(varian("alkuna", 3)[0].struktur)).toBe("CH≡C–CH₃");
  expect(kondensasi(varian("alkana", 1)[0].struktur)).toBe("CH₄");
});
test("jumlah H dari struktur selalu sama dengan rumus (semua jenis, n, varian)", () => {
  for (const j of JENIS) for (let n = minC(j); n <= MAKS_C; n++) for (const v of varian(j, n)) {
    expect(v.struktur.n).toBe(n);
    expect(totalH(v.struktur)).toBe(parseRumus(rumusMolekul(j, n)).H);
    expect(nama(v.struktur)).toBe(v.nama);
  }
});
test("contoh gugus fungsi: rumus cocok dengan kondensasi", () => {
  const hitung = (k: string) => {
    const t = k.replace(/[₀₁₂₃₄₅₆₇₈₉]/g, (c) => String("₀₁₂₃₄₅₆₇₈₉".indexOf(c)));
    return t;
  };
  for (const g of GUGUS) {
    const a = parseRumus(g.rumus), tulis = hitung(g.kondensasi).replace(/[–=≡]/g, "");
    // C, H, O, N dari teks kondensasi: hitung CH_x (C + x H), OH, O, N
    let c = 0, h = 0, o = 0, nn = 0;
    for (const m of tulis.matchAll(/C(?:H(\d?))?|O(?:H)?|NH2/g)) {
      const s = m[0];
      if (s[0] === "C") { c++; if (s.includes("H")) h += m[1] ? +m[1] : 1; } else if (s[0] === "O") { o++; if (s === "OH") h++; } else { nn++; h += 2; }
    }
    expect([c, h, o, nn]).toEqual([a.C ?? 0, a.H ?? 0, a.O ?? 0, a.N ?? 0]);
  }
});
