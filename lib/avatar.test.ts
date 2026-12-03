import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EFFECTS, shownAvatar, splitFx } from "./avatar-fx";
import { parseRakit, SLOTS } from "./avatar-parts";
import { EXTRAS, HATS } from "./rakit-extras";
import { AVATAR_RE, blocker, googlePhoto, legendOf, parseAvatar, PEEPS, peepSrc, POINTS, PRICES, randomRakit, tierOf } from "./avatar";

const points = readFileSync("supabase/migrations/20261202130000_avatar_points.sql", "utf8");
const prices = readFileSync("supabase/migrations/20261203120000_avatar_everyone.sql", "utf8");

describe("avatar", () => {
  it("parses a combo and falls back on anything else", () => {
    expect(parseAvatar("2-4-1")).toEqual([2, 4, 1]);
    for (const v of [null, "", "google", "9-0-0", "https://x"]) expect(parseAvatar(v)).toEqual([0, 0, 0]);
  });
  it("has a file for every character and rejects others", () => {
    for (let i = 0; i < PEEPS; i++) {
      expect(AVATAR_RE.test(`peep-${i}`)).toBe(true);
      expect(existsSync(`public${peepSrc(`peep-${i}`)}`)).toBe(true);
    }
    for (const v of ["peep-200", "peep-01", "peep-../x"]) expect([AVATAR_RE.test(v), peepSrc(v)]).toEqual([false, null]);
  });
  it("gives pricier avatars a louder effect", () => {
    expect(["0-0-0", "0-5-0", "0-0-4", "0-0-5", "peep-0", "peep-6", "peep-11", "google", null].map(tierOf)).toEqual([0, 1, 2, 3, 0, 1, 3, 0, 0]);
  });
  it("gives legends different looks, keeping peep-11 gold", () => {
    expect([legendOf("peep-11"), legendOf("peep-41"), legendOf("r-0-0-0-0-0-0")]).toEqual([0, 2, 0]);
  });
  it("rolls only free or owned parts", () => {
    for (const rnd of [0, 0.5, 0.999]) {
      const v = randomRakit([], () => rnd);
      expect(AVATAR_RE.test(v)).toBe(true);
      const n = parseRakit(v)!;
      for (const s of SLOTS) expect(PRICES[`${s.key}-${n[s.at]}`]).toBeUndefined();
    }
  });
  it("reads a built avatar and prices it by its parts", () => {
    expect(peepSrc("r-0-0-0-0-0-0")).toBe("/peeps/r/r-0-0-0-0-0-0.svg");
    for (const v of ["r-51-0-0-0-0-0", "r-0-0-0-0-0-12", "r-00-0-0-0-0-0", "r-0-0-0-0-0"]) expect(peepSrc(v)).toBeNull();
    expect([tierOf("r-0-0-0-0-0-0"), tierOf("r-36-0-0-0-0-0"), tierOf("r-0-0-9-0-0-0")]).toEqual([0, 2, 1]);
  });
  it("draws every builder part, hats and add-ons included", () => {
    for (const s of SLOTS) for (const name of s.names) {
      const [base, extra] = name.split("+");
      if (extra) expect(EXTRAS[extra]).toBeTruthy();
      if (!s.prop && base !== "None") expect(HATS[base]).toBeTruthy();
    }
    expect([parseRakit("r-0-0-0-0-0-0-23")?.[6], parseRakit("r-0-0-0-0-0-0-24"), tierOf("r-0-0-0-0-0-0-23")]).toEqual([23, null, 3]);
  });
  it("wears an effect on any avatar", () => {
    expect(splitFx("peep-3~e-11")).toEqual(["peep-3", 11]);
    expect([AVATAR_RE.test("google~e-0"), AVATAR_RE.test("peep-3~e-18"), AVATAR_RE.test("~e-1")]).toEqual([true, false, false]);
    expect(shownAvatar("google~e-2", "https://lh3.googleusercontent.com/a")).toBe("https://lh3.googleusercontent.com/a~e-2");
    expect([shownAvatar("google", null), shownAvatar("peep-1", null), tierOf("peep-11~e-1")]).toEqual([null, "peep-1", 0]);
  });
  it("says why a part cannot be bought", () => {
    expect(blocker("2-3", 50, 0)).toBe("kurang 30 poin");
    expect(blocker("2-5", 999, 0)).toBe("perlu 1 badge dulu");
    expect(blocker("2-5", 300, 1)).toBe("");
  });
  it("accepts only Google's image host as a photo", () => {
    expect(googlePhoto("https://lh3.googleusercontent.com/a/x=s96-c")).not.toBeNull();
    for (const v of ["http://lh3.googleusercontent.com/a", "https://lh3.googleusercontent.com.evil.test/a", "https://169.254.169.254/", "https://evil.test/?https://lh3.googleusercontent.com/"]) expect(googlePhoto(v)).toBeNull();
  });
  it("matches the prices and points in the database", () => {
    const rows = [...prices.matchAll(/\('(\d-\d|peep-\d+)', (\d+), (\d+)\)/g)].map((m) => [m[1], Number(m[2]), Number(m[3])]);
    expect(rows).toEqual(Object.entries(PRICES).filter(([k]) => !/^[hfgbcde]-/.test(k)).map(([k, p]) => [k, p.price, p.badge ?? 0]));
    const ranges = [...prices.matchAll(/\('([hfgbcde])', (\d+), (\d+), (\d+)\)/g)].map((m) => [m[1], Number(m[2]), Number(m[3]), Number(m[4])]);
    expect(ranges).toEqual([...SLOTS.flatMap((s) => s.ranges.map((r) => [s.key, ...r])), ...EFFECTS.map((e, i) => ["e", i, i, e.price])]);
    for (const [table, n] of [["chapter_progress", POINTS.bab], ["exam_attempts", POINTS.ujian], ["badges", POINTS.badge]]) expect(points).toMatch(new RegExp(`${n} \\* \\(select count\\([^)]*\\) from public\\.${table}`));
  });
});
