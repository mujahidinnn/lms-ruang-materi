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

  it("takes a trailing link line as the card button, only for safe URLs", () => {
    expect(announceBlocks("⭐ Poin\nIsi.\n[Lihat](/profil)\n\n⭐ Jahat\nIsi.\n[Klik](javascript:alert(1))")).toEqual([
      { icon: "⭐", title: "Poin", text: "Isi.", cta: { label: "Lihat", url: "/profil" } },
      { icon: "⭐", title: "Jahat", text: "Isi.\n[Klik](javascript:alert(1))" },
    ]);
  });
});
