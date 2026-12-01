import type { AstroGlobal } from "astro";

// Public, user-independent pages: the CDN serves them for 5 minutes, then
// keeps serving the old copy while one request refreshes it, and keeps it if
// that refresh fails. The free (Nano) database is then hit about once per
// page per 5 minutes, and a stall there never reaches the learner.
// Replaces Next's prerender + updateTag.
export function publicPage(Astro: AstroGlobal) {
  Astro.response.headers.set("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=86400, stale-if-error=86400");
}
