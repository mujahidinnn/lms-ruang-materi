import { afterEach, describe, expect, it, vi } from "vitest";
import { cached, invalidateContent } from "@/lib/cache";

afterEach(() => { invalidateContent(); vi.useRealTimers(); });

describe("cached", () => {
  it("retries a failed read once", async () => {
    const fn = vi.fn().mockRejectedValueOnce(new Error("statement timeout")).mockResolvedValue("ok");
    await expect(cached("a", fn)).resolves.toBe("ok");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("serves the last good value when the database keeps failing, and retries next call", async () => {
    vi.useFakeTimers();
    await expect(cached("b", async () => "lama")).resolves.toBe("lama");
    vi.advanceTimersByTime(61_000);
    const down = vi.fn().mockRejectedValue(new Error("statement timeout"));
    const p = cached("b", down);
    await vi.advanceTimersByTimeAsync(600);
    await expect(p).resolves.toBe("lama");
    await expect(cached("b", async () => "baru")).resolves.toBe("baru");
    await expect(cached("b", async () => "lagi")).resolves.toBe("baru");
  });

  it("throws when there is nothing to fall back to, and keeps no failed entry", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("x"));
    await expect(cached("c", fn)).rejects.toThrow("x");
    await expect(cached("c", async () => "ok")).resolves.toBe("ok");
  });
});
