// @ts-check
import react from "@astrojs/react";
import vercel from "@astrojs/vercel";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// Skew protection writes `?dpl=<deploy>` into every chunk's imports, yet the
// CDN caches /_astro files by path only: a chunk name shared by two deploys
// served one deploy's imports to the other's page (two React copies, "reading
// 'useContext'" of null). A folder per deploy keeps their chunks apart.
const DEPLOY = process.env.VERCEL_DEPLOYMENT_ID?.slice(-8);

// Every page renders on request (auth, drafts). Public pages set their own
// CDN Cache-Control instead of a build-time prerender.
export default defineConfig({
  site: "https://ruang-materi.mujahidin.my.id",
  output: "server",
  // Skew protection: a page from one deploy keeps loading its own JS chunks
  // after the next deploy goes live.
  adapter: vercel({ skewProtection: true }),
  // CSS inside each page: a cached page can never point at a stylesheet the
  // next deploy removed (pages showed up unstyled right after a deploy).
  build: { inlineStylesheets: "always", assets: DEPLOY ? `_astro/${DEPLOY}` : "_astro" },
  integrations: [react()],
  // Hover prefetch, like next/link did.
  prefetch: { defaultStrategy: "hover", prefetchAll: true },
  vite: {
    plugins: [tailwindcss()],
    // The Vercel env keeps its NEXT_PUBLIC_ names from the Next.js build.
    envPrefix: ["PUBLIC_", "NEXT_PUBLIC_"],
  },
});
