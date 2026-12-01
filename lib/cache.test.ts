import { afterEach, describe, expect, it, vi } from "vitest";
import { cached, invalidateContent } from "@/lib/cache";

afterEach(() => { invalidateContent(); vi.useRealTimers(); });

describe("cached", () => {
  it("tries a failed read up to 3 times", async () => {
    vi.useFakeTimers();
    const fn = vi.fn().mockRejectedValueOnce(new Error("timeout")).mockRejectedValueOnce(new Error("timeout")).mockResolvedValue("ok");
    const p = cached("a", fn);
    await vi.advanceTimersByTimeAsync(2000);
    await expect(p).resolves.toBe("ok");
    expect(fn).toHaveBeenCalledTimes(3);
    const down = vi.fn().mockRejectedValue(new Error("timeout"));
    const q = cached("a2", down);
    q.catch(() => {});
    await vi.advanceTimersByTimeAsync(2000);
    await expect(q).rejects.toThrow("timeout");
    expect(down).toHaveBeenCalledTimes(3);
  });

  it("serves the last good value when the database keeps failing, and retries next call", async () => {
    vi.useFakeTimers();
    await expect(cached("b", async () => "lama")).resolves.toBe("lama");
    vi.advanceTimersByTime(301_000);
    const down = vi.fn().mockRejectedValue(new Error("statement timeout"));
    const p = cached("b", down);
    await vi.advanceTimersByTimeAsync(2000);
    await expect(p).resolves.toBe("lama");
    await expect(cached("b", async () => "baru")).resolves.toBe("baru");
    await expect(cached("b", async () => "lagi")).resolves.toBe("baru");
  });

  it("throws when there is nothing to fall back to, and keeps no failed entry", async () => {
    vi.useFakeTimers();
    const fn = vi.fn().mockRejectedValue(new Error("x"));
    const p = cached("c", fn);
    p.catch(() => {});
    await vi.advanceTimersByTimeAsync(2000);
    await expect(p).rejects.toThrow("x");
    await expect(cached("c", async () => "ok")).resolves.toBe("ok");
  });
});
