import type { APIRoute } from "astro";
import { createElement, type FC } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import peeps from "react-peeps";
import { parseRakit } from "@/lib/avatar-parts";
import { rakitSvg } from "@/lib/rakit-svg";

const Peep = ((peeps as unknown as { default?: unknown }).default ?? peeps) as FC<Record<string, string>>;

// A built Peeps avatar, drawn from its code. The same code always gives the
// same picture, so the CDN keeps it for good.
export const GET: APIRoute = ({ params }) => {
  const parts = parseRakit(params.code);
  if (!parts) return new Response("Tidak ditemukan", { status: 404 });
  return new Response(rakitSvg(parts, (props) => renderToStaticMarkup(createElement(Peep, props))), {
    headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" },
  });
};
