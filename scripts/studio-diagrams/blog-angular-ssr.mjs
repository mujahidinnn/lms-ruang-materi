// Diagrams for Studio Proyek "blog-angular-ssr", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/blog-angular-ssr.mjs
import { mkdirSync, writeFileSync } from "node:fs";

const INK = "#0f100d", M1 = "#e3edc8", M3 = "#b5d36f";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const AH = '<marker id="ah" markerWidth="14" markerHeight="14" refX="11" refY="7" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L14 7L0 14z" fill="#0f100d"/></marker>';
const frame = (title, height, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ${height}" width="1200" height="${height}" role="img" aria-labelledby="t" font-family="system-ui, 'Segoe UI', Roboto, sans-serif">
<title id="t">${esc(title)}</title>
<defs>${AH}</defs>
<rect width="1200" height="${height}" fill="#ffffff"/>
${body}
</svg>
`;
const text = (x, y, s, { size = 22, weight = 500, anchor = "start", fill = INK, mono = false } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}"${mono ? ' font-family="ui-monospace, Menlo, Consolas, monospace"' : ""}>${esc(s)}</text>`;
const box = (x, y, w, h, { fill = "#ffffff", r = 14, sw = 4 } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"/>`;
const arrow = (d, dash) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"${dash ? ' stroke-dasharray="4 12"' : ""} marker-end="url(#ah)"/>`;
const mid = (x, y, s, o = {}) => text(x, y, s, { anchor: "middle", ...o });
const title = (s) => mid(600, 60, s, { size: 38, weight: 800 });
const node = (x, y, w, h, head, lines = [], fill = "#ffffff") =>
  box(x, y, w, h, { fill }) + mid(x + w / 2, y + 42, head, { size: 26, weight: 800 }) +
  lines.map((l, i) => mid(x + w / 2, y + 78 + i * 30, l, { size: 20 })).join("");

function mode() {
  let b = title("Kapan HTML tiap halaman dibuat");
  const lajur = [["Saat build", ["/", "/tulisan/:slug yang dikenal"], "RenderMode.Prerender", M3], ["Saat diminta", ["/cari?q=...", "slug baru dan alamat ngawur"], "RenderMode.Server", M1]];
  lajur.forEach(([h, l, m, f], i) => { b += node(60 + i * 570, 120, 510, 190, h, [...l, m], f); });
  b += mid(315, 370, "Berkas jadi, tinggal dikirim.", { size: 22 }) + mid(885, 370, "Server Node merender tiap permintaan.", { size: 22 });
  return frame("Rute yang di-prerender saat build dan rute yang dirender server saat diminta", 410, b);
}

function hidrasi() {
  let b = title("Dari HTML sampai bisa dipakai");
  const tahap = [["1. HTML tiba", ["semua teks sudah", "bisa dibaca"]], ["2. JS utama", ["halaman dihidrasi,", "blok @defer belum"]], ["3. Digulir", ["komentar terlihat:", "kodenya diunduh"]], ["4. Hidrasi", ["form komentar", "aktif"]]];
  tahap.forEach(([h, l], i) => {
    b += node(30 + i * 298, 120, 256, 150, h, l, i === 3 ? M3 : M1);
    if (i < 3) b += arrow(`M${290 + i * 298} 195 L${320 + i * 298} 195`);
  });
  b += mid(600, 340, "Blok dengan hydrate never (Baca juga) tetap HTML biasa: tautannya tetap bisa diklik.", { size: 22 });
  return frame("Urutan pemuatan halaman tulisan dengan hidrasi bertahap", 380, b);
}

const out = new URL("../../public/studio/blog-angular-ssr/", import.meta.url);
mkdirSync(out, { recursive: true });
for (const [n, s] of [["mode-render", mode()], ["hidrasi-bertahap", hidrasi()]]) writeFileSync(new URL(`${n}.svg`, out), s);
