import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AVATAR_RE, blocker, googlePhoto, parseAvatar, PEEPS, peepSrc, POINTS, PRICES, randomAvatar, tierOf } from "./avatar";

const points = readFileSync("supabase/migrations/20261202130000_avatar_points.sql", "utf8");
const prices = readFileSync("supabase/migrations/20261202150000_avatar_more_peeps.sql", "utf8");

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
    for (const v of ["peep-42", "peep-01", "peep-../x"]) expect([AVATAR_RE.test(v), peepSrc(v)]).toEqual([false, null]);
  });
  it("gives pricier avatars a louder effect", () => {
    expect(["0-0-0", "0-5-0", "0-0-4", "0-0-5", "peep-0", "peep-6", "peep-11", "google", null].map(tierOf)).toEqual([0, 1, 2, 3, 0, 1, 3, 0, 0]);
  });
  it("rolls only free or owned parts", () => {
    expect(randomAvatar([], () => 0.999)).toEqual([2, 2, 1]);
    expect(randomAvatar(["2-5"], () => 0.999)).toEqual([2, 2, 5]);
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
    expect(rows).toEqual(Object.entries(PRICES).map(([k, p]) => [k, p.price, p.badge ?? 0]));
    for (const [table, n] of [["chapter_progress", POINTS.bab], ["exam_attempts", POINTS.ujian], ["badges", POINTS.badge]]) expect(points).toMatch(new RegExp(`${n} \\* \\(select count\\([^)]*\\) from public\\.${table}`));
  });
});
