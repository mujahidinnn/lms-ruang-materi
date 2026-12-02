// @ts-check
import react from "@astrojs/react";
import vercel from "@astrojs/vercel";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// Every page renders on request (auth, drafts). Public pages set their own
// CDN Cache-Control instead of a build-time prerender.
export default defineConfig({
  site: "https://ruang-materi.mujahidin.my.id",
  output: "server",
  // No skew protection: it writes `?dpl=<deploy>` into every chunk's imports,
  // but old deploys were never served (404) and the CDN caches /_astro by path,
  // so one page mixed two deploys' imports (two React copies, "reading
  // 'useContext'" of null). Plain content-hashed chunks stay valid across
  // deploys; a chunk a deploy removed reloads the page (Base.astro).
  adapter: vercel(),
  // CSS inside each page: a cached page can never point at a stylesheet the
  // next deploy removed (pages showed up unstyled right after a deploy).
  // `_astro/v2`: while skew protection was on, the CDN and browsers cached
  // /_astro/<name> with imports carrying `?dpl=`. A new folder keeps every
  // chunk off those poisoned (immutable) entries. Stable across deploys.
  build: { inlineStylesheets: "always", assets: "_astro/v2" },
  integrations: [react()],
  // Hover prefetch, like next/link did.
  prefetch: { defaultStrategy: "hover", prefetchAll: true },
  vite: {
    plugins: [tailwindcss()],
    // The Vercel env keeps its NEXT_PUBLIC_ names from the Next.js build.
    envPrefix: ["PUBLIC_", "NEXT_PUBLIC_"],
    // @vercel/og loads its wasm and font with require("fs"); bundled it breaks.
    ssr: { external: ["@vercel/og"] },
  },
});
