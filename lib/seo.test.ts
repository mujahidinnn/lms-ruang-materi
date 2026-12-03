import { expect, test } from "vitest";
import { clip, excerpt } from "./seo";

test("excerpt keeps prose only", () => {
  const md = "## Tujuan\n\n- Satu\n- Dua\n\n## Isi\n\n```js\nx()\n\ny()\n```\n\n![a](b.png)\n\nSet itu **unik**, lihat [dokumen](https://x.id).";
  expect(excerpt(md)).toBe("Set itu unik, lihat dokumen.");
});

test("clip cuts at a word", () => {
  expect(clip("satu dua tiga", 10)).toBe("satu dua…");
});
