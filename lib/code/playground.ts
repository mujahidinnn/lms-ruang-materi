// The playground's web mode is one complete HTML file. The sandbox wants the
// parts apart (markup, CSS, and JS that runs through the loop guard), so the
// file is split here. `local` holds the playground's other files (style.css,
// script.js): links to them are inlined, links to anything else are dropped
// with a note instead of failing silently.
const EXTERNAL = /^(https?:)?\/\//i;
const attr = (tag: string, name: string) => {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return m ? (m[1] ?? m[2] ?? m[3]) : undefined;
};

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };

const LOCAL_NOTE = (from: string) => `"${from}" tidak ada di playground. Berkas yang tersedia: index.html, style.css, dan script.js.`;
const bare = (p: string) => p.replace(/^\.\//, "");

export function splitDocument(src: string, local: Record<string, string> = {}): { files: { html: string; css: string; js: string }; notes: string[]; title: string } {
  const notes: string[] = [];
  // What a browser tab would show: the first <title>, entities decoded.
  const title = (src.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1] ?? "").replace(/&(?:amp|lt|gt|quot|#39);/g, (e) => ENTITIES[e]).replace(/\s+/g, " ").trim();
  const css: string[] = [];
  const js: string[] = [];
  const html = src
    // One pass for <style> and <link> keeps the CSS in document order.
    .replace(/<style\b[^>]*>([\s\S]*?)<\/style\s*>|<link\b[^>]*>/gi, (whole, c: string | undefined) => {
      if (c !== undefined) return (css.push(c), "");
      if (!/rel\s*=\s*["']?stylesheet/i.test(whole)) return whole;
      const from = attr(whole, "href");
      if (!from || EXTERNAL.test(from)) return whole;
      if (bare(from) in local) return (css.push(local[bare(from)]), "");
      notes.push(LOCAL_NOTE(from));
      return "";
    })
    .replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi, (whole, attrs: string, body: string) => {
      const tag = `<script ${attrs}>`;
      const type = attr(tag, "type");
      if (type && !/javascript|module/i.test(type)) return whole; // JSON or template data stays put
      const from = attr(tag, "src");
      if (from) {
        if (EXTERNAL.test(from)) return whole;
        if (bare(from) in local) return (js.push(local[bare(from)]), "");
        notes.push(LOCAL_NOTE(from));
        return "";
      }
      if (type && /module/i.test(type)) notes.push("Skrip type=\"module\" dijalankan sebagai skrip biasa, jadi import tidak jalan.");
      js.push(body);
      return "";
    });
  return { files: { html, css: css.join("\n"), js: js.join("\n") }, notes: [...new Set(notes)], title };
}

// A shared draft travels in the URL hash: deflate-raw + base64url, no server.
const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const pipe = async (b: Uint8Array, t: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(t)).arrayBuffer());

export async function encodeShare(mode: string, files: Record<string, string | undefined>): Promise<string> {
  return `${mode}.${b64url(await pipe(new TextEncoder().encode(JSON.stringify(files)), new CompressionStream("deflate-raw")))}`;
}

export async function decodeShare(hash: string): Promise<{ mode: string; files: Record<string, string> } | null> {
  const m = hash.match(/^#?kode=([a-z]+)\.([\w-]+)$/);
  if (!m) return null;
  try {
    const files = JSON.parse(new TextDecoder().decode(await pipe(unb64url(m[2]), new DecompressionStream("deflate-raw"))));
    if (!files || typeof files !== "object") return null;
    return { mode: m[1], files: Object.fromEntries(Object.entries(files).filter(([, v]) => typeof v === "string")) as Record<string, string> };
  } catch {
    return null;
  }
}
