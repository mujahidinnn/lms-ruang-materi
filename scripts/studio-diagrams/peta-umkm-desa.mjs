// Diagrams for Studio Proyek "peta-umkm-desa", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/peta-umkm-desa.mjs
import { mkdirSync, writeFileSync } from "node:fs";

const INK = "#0f100d", M1 = "#e3edc8", M3 = "#b5d36f";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const frame = (title, height, body, defs = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ${height}" width="1200" height="${height}" role="img" aria-labelledby="t" font-family="system-ui, 'Segoe UI', Roboto, sans-serif">
<title id="t">${esc(title)}</title>
<defs>${defs}</defs>
<rect width="1200" height="${height}" fill="#ffffff"/>
${body}
</svg>
`;
const text = (x, y, s, { size = 28, weight = 600, anchor = "start", fill = INK, mono = false } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}"${mono ? ' font-family="ui-monospace, Menlo, Consolas, monospace"' : ""}>${esc(s)}</text>`;
const box = (x, y, w, h, { fill = "#ffffff", r = 14, sw = 4 } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"/>`;
const AH = '<marker id="ah" markerWidth="14" markerHeight="14" refX="11" refY="7" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L14 7L0 14z" fill="#0f100d"/></marker>';
const arrow = (x1, y1, x2, y2, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="5" stroke-linecap="round"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""} marker-end="url(#ah)"${o.both ? ' marker-start="url(#ah)"' : ""}/>`;
const S = (o = {}) => ({ size: 22, weight: 500, ...o });
const note = (y, s, w = 500) => text(600, y, s, { size: 24, anchor: "middle", weight: w });
const node = (x, y, w, h, title, lines = [], fill = "#ffffff", mono = false) =>
  box(x - w / 2, y, w, h, { fill, r: 16 }) + text(x, y + 40, title, { size: 26, weight: 800, anchor: "middle" }) +
  lines.map((l, i) => text(x, y + 76 + i * 30, l, S({ anchor: "middle", mono }))).join("");

function alurData() {
  let b = text(600, 62, "Alur data Peta UMKM: satu arah, digambar ulang dari state", { size: 38, weight: 800, anchor: "middle" });
  b += node(190, 110, 300, 130, "umkm.geojson", ["FeatureCollection", "Point [lon, lat] + properti"], M1);
  b += node(600, 110, 300, 130, "fetch + validasi", ["fiturValid()", "titik rusak dilewati"]);
  b += node(1010, 110, 300, 130, "item (Map)", ["id -> properti + marker", "L.marker([lat, lon])"]);
  b += arrow(342, 175, 448, 175) + arrow(752, 175, 858, 175);
  b += node(190, 340, 300, 130, "Pengguna", ["ketik di kolom cari", "klik kategori"]);
  b += node(600, 340, 300, 130, "state", ["{ q, kategori }", "satu-satunya sumber"], M3, true);
  b += node(1010, 340, 300, 130, "tampil()", ["cocok() menyaring item", "jalan tiap state berubah"]);
  b += arrow(342, 405, 448, 405) + arrow(752, 405, 858, 405);
  b += arrow(1010, 242, 1010, 336);
  b += node(560, 580, 380, 130, "Peta", ["cluster + marker per kategori", "popup dibangun dengan DOM"], M1);
  b += node(1010, 580, 300, 130, "Daftar samping", ["satu baris per usaha", "tombol, bisa lewat keyboard"], M1);
  b += arrow(930, 472, 640, 576) + arrow(1010, 472, 1010, 576);
  b += arrow(752, 645, 858, 645, { dash: "10 10", both: true });
  b += text(805, 624, "sinkron", S({ anchor: "middle", weight: 700, size: 20 }));
  b += note(790, "Klik baris: peta terbang ke marker. Klik marker: baris disorot (aria-current).");
  return frame("Alur data Peta UMKM: umkm.geojson dibaca lewat fetch dan divalidasi, jadi item marker, disaring oleh tampil() berdasarkan state, lalu digambar ke peta dan daftar yang tersinkron", 830, b, AH);
}

function tataLetak() {
  let b = text(600, 62, "Tata letak responsif: dua kolom di layar lebar, bertumpuk di ponsel", { size: 32, weight: 800, anchor: "middle" });
  // lebar
  b += text(330, 130, "Layar lebar (800 px ke atas)", { size: 26, weight: 800, anchor: "middle" });
  b += box(50, 150, 560, 500, { r: 18 });
  b += box(66, 166, 528, 50, { fill: "#0f100d", r: 8, sw: 2 }) + text(84, 200, "Peta UMKM Desa Karangasri", { size: 22, fill: "#fff", weight: 700 });
  b += box(66, 228, 528, 56, { fill: M1, r: 8, sw: 2 }) + text(330, 264, "cari  |  kategori  |  Lokasi saya", S({ anchor: "middle" }));
  b += box(66, 296, 340, 338, { fill: "#f1f4e8", r: 8, sw: 2 }) + text(236, 450, "Peta", { size: 34, anchor: "middle", weight: 800 }) + text(236, 486, "marker + cluster", S({ anchor: "middle" }));
  b += box(418, 296, 176, 338, { fill: "#ffffff", r: 8, sw: 2 }) + text(506, 336, "Daftar", { size: 26, anchor: "middle", weight: 800 });
  for (let i = 0; i < 4; i++) b += box(430, 354 + i * 62, 152, 48, { r: 8, sw: 2, fill: i === 1 ? M3 : "#fff" });
  // ponsel
  b += text(900, 130, "Ponsel (di bawah 800 px)", { size: 26, weight: 800, anchor: "middle" });
  b += box(760, 150, 280, 500, { r: 30 });
  b += box(774, 170, 252, 44, { fill: "#0f100d", r: 8, sw: 2 }) + text(790, 200, "Peta UMKM Desa", { size: 20, fill: "#fff", weight: 700 });
  b += box(774, 224, 252, 70, { fill: M1, r: 8, sw: 2 }) + text(900, 256, "cari  |  kategori", S({ anchor: "middle", size: 20 })) + text(900, 282, "Lokasi saya", S({ anchor: "middle", size: 20 }));
  b += box(774, 304, 252, 160, { fill: "#f1f4e8", r: 8, sw: 2 }) + text(900, 392, "Peta (45% tinggi)", { size: 24, anchor: "middle", weight: 800 });
  b += box(774, 474, 252, 160, { r: 8, sw: 2 }) + text(900, 502, "Daftar (bisa digulir)", { size: 20, anchor: "middle", weight: 800 });
  for (let i = 0; i < 2; i++) b += box(786, 514 + i * 56, 228, 44, { r: 8, sw: 2, fill: i === 0 ? M3 : "#fff" });
  b += note(700, "Satu CSS grid: grid-template-columns: 1fr 340px muncul hanya lewat @media (min-width: 800px).");
  return frame("Dua tata letak aplikasi: layar lebar dengan peta di kiri dan daftar di kanan, ponsel dengan peta di atas dan daftar di bawah", 750, b);
}

function urutanKoordinat() {
  let b = text(600, 62, "Satu titik, dua urutan: jangan tertukar", { size: 40, weight: 800, anchor: "middle" });
  b += node(280, 110, 440, 200, "GeoJSON (RFC 7946)", [], M1);
  b += text(280, 230, "[110.417, -7.665]", { size: 40, weight: 800, anchor: "middle", mono: true });
  b += text(160, 285, "lon (x)", S({ anchor: "middle", weight: 700 })) + text(390, 285, "lat (y)", S({ anchor: "middle", weight: 700 }));
  b += node(920, 110, 440, 200, "Leaflet", [], M1);
  b += text(920, 230, "[-7.665, 110.417]", { size: 40, weight: 800, anchor: "middle", mono: true });
  b += text(790, 285, "lat (y)", S({ anchor: "middle", weight: 700 })) + text(1050, 285, "lon (x)", S({ anchor: "middle", weight: 700 }));
  b += arrow(512, 210, 678, 210) + text(595, 190, "balik", S({ anchor: "middle", weight: 700 }));
  b += text(595, 245, "di app.js", S({ anchor: "middle", size: 20 }));
  b += box(60, 360, 1080, 150, { r: 16, fill: "#fff" });
  b += text(600, 408, "Kalau tertukar: lintang 110 tidak ada di bumi (batasnya -90 sampai 90)", { size: 28, weight: 800, anchor: "middle" });
  b += text(600, 452, "Marker hilang atau menumpuk di tepi peta. Skrip validasi mengecek kotak desa,", S({ anchor: "middle", size: 24 }));
  b += text(600, 486, "jadi koordinat tertukar langsung ketahuan sebelum sampai ke browser.", S({ anchor: "middle", size: 24 }));
  return frame("GeoJSON menyimpan koordinat sebagai [lon, lat] sedangkan Leaflet memakai [lat, lon]; titik tertukar jatuh di luar kotak desa", 560, b, AH);
}

mkdirSync("public/studio/peta-umkm-desa", { recursive: true });
for (const [n, s] of Object.entries({ "alur-data": alurData(), "tata-letak": tataLetak(), "urutan-koordinat": urutanKoordinat() }))
  writeFileSync(`public/studio/peta-umkm-desa/${n}.svg`, s);
console.log("ok");
