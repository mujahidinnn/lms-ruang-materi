import { ImageResponse } from "@vercel/og";
import type { APIRoute } from "astro";
import { createElement as h, type CSSProperties, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Avatar from "@/components/profil/Avatar";
import { googlePhoto, peepSrc } from "@/lib/avatar";
import { splitFx } from "@/lib/avatar-fx";
import { LOGO_SRC } from "@/lib/logo-svg";
import { SITE_URL } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

// The link preview of a public profile (WhatsApp, Discord and friends),
// rendered on request so nothing is stored.
const INK = "#0f100d";
const box = (style: CSSProperties, ...children: ReactNode[]) => h("div", { style: { display: "flex", ...style } }, ...children);
const card = { background: "#ffffff", border: `4px solid ${INK}`, borderRadius: 28, boxShadow: `8px 8px 0 ${INK}` };

export const GET: APIRoute = async ({ params, url }) => {
  const { data } = await (await createClient()).rpc("public_profile", { p_handle: params.handle ?? "" });
  const p = data as { name: string; avatar: string | null; chapters: number; best_streak: number; certificates: unknown[]; badges: string[] } | null;
  if (!p) return new Response("Tidak ditemukan", { status: 404 });
  const [avatar] = splitFx(p.avatar); // effects move; the preview is still
  const photo = googlePhoto(avatar);
  const peep = peepSrc(avatar);
  const face = photo ?? (peep ? new URL(peep, import.meta.env.DEV ? url.origin : SITE_URL).href : `data:image/svg+xml,${encodeURIComponent(renderToStaticMarkup(h(Avatar, { value: avatar })).replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"'))}`);
  const stats: [number, string][] = [[p.chapters, "bab selesai"], [p.certificates.length, "sertifikat"], [p.badges.length, "badge"], [p.best_streak, "streak terbaik"]];

  const image = new ImageResponse(
    box(
      { width: "100%", height: "100%", background: "#c6e59a", color: INK, padding: 56, flexDirection: "column", justifyContent: "space-between" },
      box({ alignItems: "center", gap: 48 },
        h("img", { src: face, width: 280, height: 280, style: { borderRadius: photo ? 140 : 0 } }),
        box({ flexDirection: "column", gap: 20, width: 720 },
          box({ alignItems: "center", gap: 14, fontSize: 34 }, h("img", { src: LOGO_SRC, width: 56, height: 56 }), "Ruang Materi"),
          box({ ...card, fontSize: p.name.length > 18 ? 52 : 72, padding: "16px 32px", transform: "rotate(-2deg)" }, p.name.slice(0, 40)),
          box({ fontSize: 32 }, "Lihat progres belajarku"),
        ),
      ),
      box({ gap: 24 }, ...stats.map(([n, label]) => box({ ...card, flex: 1, flexDirection: "column", alignItems: "center", padding: 20 }, box({ fontSize: 72 }, String(n)), box({ fontSize: 26 }, label)))),
    ),
    { width: 1200, height: 630 },
  );
  return new Response(image.body, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=0, s-maxage=3600", "X-Robots-Tag": "noindex" } });
};
