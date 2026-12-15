import { expect, test } from "vitest";
import { accel, area, extent, kind, pos, vel } from "./gerak";
import { num } from "./num-id";

test("GLB dan GLBB", () => {
  expect(pos(5, 0, 4)).toBe(20);
  expect(accel("glb", 3)).toBe(0);
  expect(pos(2, 3, 4)).toBe(32); // 8 + 24
  expect(vel(2, 3, 4)).toBe(14);
});

test("luas v-t = perpindahan", () => {
  for (const [v0, a, t] of [[5, 0, 3], [2, 3, 4], [10, -2, 7], [-4, 2, 6]]) {
    expect(area(v0, a, t)).toBeCloseTo(pos(v0, a, t), 9);
  }
  // integral numerik
  let s = 0;
  for (let i = 0; i < 1000; i++) s += vel(2, 3, (i + 0.5) * 0.004) * 0.004;
  expect(s).toBeCloseTo(32, 3);
});

test("rentang dan jenis gerak", () => {
  expect(extent((t) => pos(0, 2, t))).toEqual([0, 100]);
  expect(kind(5, 0, 1)).toBe("tetap");
  expect(kind(0, 0, 1)).toBe("diam");
  expect(kind(0, 2, 0)).toBe("mulai");
  expect(kind(2, 3, 1)).toBe("cepat");
  expect(kind(10, -2, 1)).toBe("lambat");
  expect(kind(10, -2, 5)).toBe("balik");
  expect(num(9.8)).toBe("9,8");
  expect(num(-0.001, 1)).toBe("0,0");
});
