import { describe, expect, it } from "vitest";
import { announceBlocks } from "./announce-blocks";

describe("announceBlocks", () => {
  it("turns emoji headings into cards and keeps other text", () => {
    expect(announceBlocks("Halo.\n\n🧑‍🎨 Avatar\nPilih karakter.\n\n⭐ Hanya satu baris\n\n\nDua\nbaris")).toEqual([
      { text: "Halo." },
      { icon: "🧑‍🎨", title: "Avatar", text: "Pilih karakter." },
      { text: "⭐ Hanya satu baris" },
      { text: "Dua\nbaris" },
    ]);
  });
});
