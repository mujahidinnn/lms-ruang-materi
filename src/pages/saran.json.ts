import type { APIRoute } from "astro";
import { searchContent } from "@/lib/content";

// Suggestions for the search boxes: the same FTS as /cari, trimmed to a few
// titles. Public and user-independent, so the CDN may cache it per query.
export const GET: APIRoute = async ({ url }) => {
  const hits = await searchContent(url.searchParams.get("q") ?? "").catch(() => []);
  const pick = (kind: string, n: number) => hits.filter((h) => h.kind === kind).slice(0, n).map((h) => ({ title: h.title, context: h.context, href: h.href }));
  return new Response(JSON.stringify({ kelas: pick("kelas", 5), bab: pick("bab", 5) }), {
    headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=3600" },
  });
};
