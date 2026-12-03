import { describe, expect, it } from "vitest";
import { HANDLE_RE, handleIdeas, slugHandle } from "./handle";

describe("handle", () => {
  it("makes a valid address out of a name", () => {
    expect(slugHandle("  Mujahidin! ")).toBe("mujahidin");
    expect(slugHandle("Siti Nur'aini Élodie")).toBe("siti-nur-aini-elodie");
    expect([slugHandle("Al"), slugHandle("🔥🔥"), slugHandle("")]).toEqual(["al-id", "", ""]);
    for (const v of [slugHandle("a".repeat(29) + " bc"), ...handleIdeas("x".repeat(30), 2026)]) expect(v).toMatch(HANDLE_RE);
  });
});
