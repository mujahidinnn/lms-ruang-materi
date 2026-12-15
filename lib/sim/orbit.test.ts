import { expect, test } from "vitest";
import { G, SISTEM, awal, elemen, energiSpesifik, gaya, ilmiah, jarak, langkah, luasSapuan, periodeLingkaran, vLepas, vLingkaran, momentumSudut } from "./orbit";

const GM = G * SISTEM[0].M;

test("kecepatan orbit lingkaran r=7e6 m di Bumi = 7,546 km/s", () => {
  expect(vLingkaran(GM, 7e6) / 1000).toBeCloseTo(7.546, 2);
  expect(vLepas(GM, 7e6) / vLingkaran(GM, 7e6)).toBeCloseTo(Math.SQRT2, 12);
});

test("gaya gravitasi 500 kg pada r=7e6 m", () => {
  expect(gaya(SISTEM[0].M, 500, 7e6)).toBeCloseTo(4067.3, 0);
  expect(ilmiah(4067.3)).toBe("4,07 × 10³");
  expect(ilmiah(0.00123)).toBe("1,23 × 10⁻³");
});

function jalan(f: number, n: number) {
  const r = 7e6, P = periodeLingkaran(GM, r);
  let s = awal(GM, r, f);
  const e0 = energiSpesifik(s, GM), L0 = momentumSudut(s);
  const dt = P / 3000;
  let rmin = Infinity, rmax = 0;
  for (let i = 0; i < n; i++) { s = langkah(s, GM, dt); rmin = Math.min(rmin, jarak(s)); rmax = Math.max(rmax, jarak(s)); }
  return { s, e0, L0, rmin, rmax, e1: energiSpesifik(s, GM) };
}

test("lingkaran: jari-jari tetap selama 2 periode", () => {
  const o = jalan(1, 6000);
  expect(o.rmax / o.rmin).toBeCloseTo(1, 5);
  expect(jarak(o.s)).toBeCloseTo(7e6, -3);
});

test("elips: energi dan momentum sudut terjaga", () => {
  const o = jalan(1.25, 9000);
  expect(Math.abs((o.e1 - o.e0) / o.e0)).toBeLessThan(1e-4);
  expect(Math.abs((momentumSudut(o.s) - o.L0) / o.L0)).toBeLessThan(1e-9);
  const el = elemen(awal(GM, 7e6, 1.25), GM);
  expect(el.jenis).toBe("elips");
  expect(o.rmax).toBeLessThanOrEqual(el.apo * 1.001);
});

test("jenis lintasan menurut faktor kecepatan", () => {
  expect(elemen(awal(GM, 7e6, 1), GM).jenis).toBe("lingkaran");
  expect(elemen(awal(GM, 7e6, 1.4), GM).jenis).toBe("elips");
  expect(elemen(awal(GM, 7e6, 1.5), GM).jenis).toBe("lepas");
});

test("Kepler 2: luas sapuan sama untuk selang waktu sama", () => {
  const r = 7e6, P = periodeLingkaran(GM, r), dt = P / 3000;
  let s = awal(GM, r, 1.25);
  const pts = [{ x: s.x, y: s.y }];
  for (let i = 0; i < 12000; i++) { s = langkah(s, GM, dt); pts.push({ x: s.x, y: s.y }); }
  const a = luasSapuan(pts.slice(0, 301)), b = luasSapuan(pts.slice(4000, 4301));
  expect(b / a).toBeCloseTo(1, 2);
  expect(luasSapuan([{ x: 1, y: 0 }, { x: 0, y: 1 }])).toBeCloseTo(0.5, 12);
});
