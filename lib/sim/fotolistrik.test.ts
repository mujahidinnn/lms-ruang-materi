import { expect, test } from "vitest";
import { arusFoto, ekMaks, fotonEv, freqAmbang, kelajuan, lepas, nmAmbang, nmKeHz, potensialHenti } from "./fotolistrik";

test("400 nm: foton 3,10 eV; pada natrium Ek maks 0,35 eV", () => {
  expect(fotonEv(400)).toBeCloseTo(3.0996, 3);
  expect(ekMaks(400, 2.75)).toBeCloseTo(0.35, 2);
  expect(potensialHenti(400, 2.75)).toBeCloseTo(0.35, 2);
});
test("λ ambang natrium ≈ 451 nm; frekuensi ambang ≈ 6,65e14 Hz", () => {
  expect(nmAmbang(2.75)).toBeCloseTo(450.85, 1);
  expect(freqAmbang(2.75)).toBeCloseTo(6.65e14, -12);
  expect(nmKeHz(nmAmbang(2.75))).toBeCloseTo(freqAmbang(2.75), -3);
});
test("di bawah ambang: tidak ada elektron dan arus nol meski intensitas penuh", () => {
  expect(lepas(500, 2.75)).toBe(false);
  expect(ekMaks(500, 2.75)).toBe(0);
  expect(arusFoto(500, 2.75, 1)).toBe(0);
});
test("di atas ambang: arus sebanding intensitas", () => {
  expect(arusFoto(300, 2.75, 1) / arusFoto(300, 2.75, 0.5)).toBeCloseTo(2, 10);
});
test("kelajuan elektron 1 eV ≈ 5,93e5 m/s", () => {
  expect(kelajuan(1)).toBeCloseTo(5.93e5, -3);
});
