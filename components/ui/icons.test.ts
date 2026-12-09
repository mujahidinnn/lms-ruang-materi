import { expect, test } from "vitest";
import { TRACK_PRESETS, trackIcon } from "./icons";

test("track icon follows whole words in the slug", () => {
  const cases = { "digital-marketing": "megafon", "belajar-ai": "otak", "administrasi-perkantoran": "berkas", "git-dan-kolaborasi": "git", "data-science": "data", "dasar-pemrograman": "terminal" } as const;
  for (const [slug, key] of Object.entries(cases)) expect(trackIcon(slug), slug).toBe(TRACK_PRESETS[key][1]);
});
