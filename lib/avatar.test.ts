import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LOCKS, parseAvatar, randomAvatar, unlocked } from "./avatar";

const none = { bab: 0, ujian: 0, badge: 0 };

describe("avatar", () => {
  it("parses a combo and falls back on anything else", () => {
    expect(parseAvatar("2-4-1")).toEqual([2, 4, 1]);
    for (const v of [null, "", "google", "9-0-0", "https://x"]) expect(parseAvatar(v)).toEqual([0, 0, 0]);
  });
  it("opens a part only when every requirement is met", () => {
    expect(unlocked(2, 4, { ...none, bab: 20 })).toBe(false);
    expect(unlocked(2, 4, { ...none, bab: 20, ujian: 1 })).toBe(true);
    expect(randomAvatar(none, () => 0.999)).toEqual([2, 2, 1]);
  });
  it("matches the lock table in the database", () => {
    const sql = readFileSync("supabase/migrations/20261202120000_avatar.sql", "utf8");
    const rows = [...sql.matchAll(/\((\d), (\d), (\d+), (\d+), (\d+)\)/g)].map((m) => m.slice(1).map(Number));
    const ts = Object.entries(LOCKS).map(([k, n]) => [...k.split("-").map(Number), n.bab ?? 0, n.ujian ?? 0, n.badge ?? 0]);
    expect(rows).toEqual(ts);
  });
});
