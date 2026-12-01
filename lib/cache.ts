// Published content, kept in memory for 5 minutes per server instance (this
// replaces Next's 'use cache' + cacheTag). Publishing clears this instance;
// others catch up within TTL_MS, and the CDN within its s-maxage (see
// src/lib/cdn.ts).
// ponytail: per-instance memory, a shared store (Vercel Runtime Cache, Redis) if staleness after publish matters.
const TTL_MS = 300_000;
const ATTEMPTS = 3;
const RETRY_MS = 500;
const store = new Map<string, { at: number; value: Promise<unknown> }>();

export function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value as Promise<T>;
  // A busy database (right after a deploy every instance starts cold) can hit
  // the statement timeout: try up to ATTEMPTS times, then serve the last good
  // value. Past that the 500 page reloads itself.
  let stale = false;
  let attempt = fn();
  for (let i = 1; i < ATTEMPTS; i++) attempt = attempt.catch(() => new Promise((r) => setTimeout(r, RETRY_MS * i)).then(fn));
  const value = attempt
    .catch((e) => {
      if (!hit) throw e;
      stale = true;
      return hit.value as Promise<T>;
    });
  const entry = { at: Date.now(), value };
  store.set(key, entry);
  // A failed read is not kept: drop it, or keep the stale entry's old time so
  // the next call tries the database again.
  const forget = () => {
    if (store.get(key) !== entry) return;
    if (hit && stale) store.set(key, hit);
    else store.delete(key);
  };
  value.then(() => stale && forget(), forget);
  return value;
}

export function invalidateContent() {
  store.clear();
}
