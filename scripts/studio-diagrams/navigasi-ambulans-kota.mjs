// Diagrams for Studio Proyek "navigasi-ambulans-kota", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/navigasi-ambulans-kota.mjs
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
const arrow = (x1, y1, x2, y2, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="5" stroke-linecap="round"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""} marker-end="url(#ah)"/>`;
const S = (o = {}) => ({ size: 22, weight: 500, ...o });
const note = (y, s, w = 500) => text(600, y, s, { size: 24, anchor: "middle", weight: w });
// A box with a bold title and smaller lines under it, centered on x.
const node = (x, y, w, h, title, lines = [], fill = "#ffffff", mono = false) =>
  box(x - w / 2, y, w, h, { fill, r: 16 }) + text(x, y + 40, title, { size: 26, weight: 800, anchor: "middle" }) +
  lines.map((l, i) => text(x, y + 76 + i * 30, l, S({ anchor: "middle", mono }))).join("");

const line = (x1, y1, x2, y2, dash) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="3"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const circle = (x, y, r, fill = "#ffffff") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="4"/>`;


const BLUE = "#cfe3ec";

function arsitektur() {
  let b = text(600, 58, "Alur data: dari berkas OSM sampai peta", { size: 38, weight: 800, anchor: "middle" });
  const W = 250;
  b += node(150, 100, W, 130, "data/kota.osm", ["66 node, 27 way", "tag highway, oneway"]);
  b += node(450, 100, W, 130, "impor-osm.js", ["potong di simpang", "bobot dalam detik"]);
  b += node(800, 100, W, 130, "PostGIS: jalan", ["simpul, rumah_sakit", "sungai"], M3);
  b += node(1070, 100, 230, 130, "penutupan", ["jalan_id, mulai,", "selesai"], M1);
  b += arrow(277, 165, 321, 165) + arrow(577, 165, 671, 165);
  b += node(800, 290, W, 130, "view ruas_aktif", ["cost = -1 bila ada", "penutupan berlaku"], M3);
  b += arrow(800, 232, 800, 286);
  b += arrow(1050, 232, 920, 296);
  b += node(450, 290, 220, 130, "pgRouting 4.0", ["dijkstra, aStar,", "drivingDistance"]);
  b += arrow(672, 355, 566, 355) + text(619, 338, "Edges SQL", { size: 18, weight: 700, anchor: "middle" });
  b += node(450, 490, W, 150, "API Express 5", ["POST /rute", "GET /area-layanan", "POST /penutupan"], M1);
  b += arrow(450, 422, 450, 486) + text(468, 462, "baris hasil", S({ size: 18 }));
  b += node(130, 490, 220, 150, "Peta MapLibre", ["klik kejadian", "rute beranimasi", "area, ruas ditutup"]);
  b += arrow(322, 565, 242, 565) + text(282, 548, "GeoJSON", { size: 18, weight: 700, anchor: "middle" });
  b += box(760, 480, 400, 170, { r: 16, sw: 3 });
  b += text(780, 520, "Graf tidak disalin ke Node:", S({ weight: 800 }));
  b += text(780, 556, "algoritma berjalan di dalam", S());
  b += text(780, 586, "PostgreSQL, dekat datanya.", S());
  b += text(780, 626, "Node hanya mengirim SQL.", S({ weight: 700 }));
  return frame("Berkas OSM diimpor ke tabel jalan di PostGIS, view ruas_aktif menggabungkan penutupan, pgRouting membaca view lewat Edges SQL, API Express menjawab, peta MapLibre menampilkan", 700, b, AH);
}

function grafDariOsm() {
  let b = text(600, 58, "Dari satu way OSM menjadi ruas dan simpul", { size: 38, weight: 800, anchor: "middle" });
  const xs = [100, 325, 550, 775, 1000];
  // 1. way OSM
  b += text(50, 118, "1. Satu way OSM: daftar node", { size: 26, weight: 800 });
  b += line(xs[0], 190, xs[4], 190);
  for (const x of [xs[1], xs[3]]) b += `<line x1="${x}" y1="130" x2="${x}" y2="172" stroke="${INK}" stroke-width="3" stroke-dasharray="8 8"/>` + text(x + 12, 150, "way lain", S({ size: 18 }));
  xs.forEach((x, i) => { b += circle(x, 190, 13, i === 1 || i === 3 ? M3 : "#ffffff") + text(x, 232, `n${i + 1}`, S({ anchor: "middle", mono: true, size: 20 })); });
  b += text(1150, 262, "n2 dan n4 dipakai way lain: persimpangan", S({ anchor: "end", size: 19 }));
  // 2. ruas
  b += text(50, 322, "2. Dipotong di persimpangan menjadi tiga ruas (baris tabel jalan)", { size: 26, weight: 800 });
  const seg = [[xs[0], xs[1], "ruas 1"], [xs[1], xs[3], "ruas 2"], [xs[3], xs[4], "ruas 3"]];
  seg.forEach(([x1, x2, nm], i) => {
    b += `<line x1="${x1 + 6}" y1="392" x2="${x2 - 6}" y2="392" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><line x1="${x1 + 6}" y1="392" x2="${x2 - 6}" y2="392" stroke="${i === 1 ? M3 : M1}" stroke-width="8" stroke-linecap="round"/>`;
    b += text((x1 + x2) / 2, 366, nm, S({ anchor: "middle", weight: 800 }));
  });
  b += circle(xs[2], 392, 8, "#ffffff") + text(xs[2], 436, "n3: titik biasa, tetap di geometri ruas 2", S({ anchor: "middle", size: 19 }));
  [xs[0], xs[1], xs[3], xs[4]].forEach((x) => { b += circle(x, 392, 13, "#ffffff"); });
  // 3. simpul
  b += text(50, 492, "3. pgr_extractVertices: ujung ruas yang sama menjadi satu simpul", { size: 26, weight: 800 });
  const vx = [xs[0], xs[1], xs[3], xs[4]];
  vx.forEach((x, i) => { b += circle(x, 570, 22, M3) + text(x, 578, `${i + 1}`, S({ anchor: "middle", weight: 800 })); });
  [[0, 1], [1, 2], [2, 3]].forEach(([a, c], i) => {
    b += arrow(vx[a] + 26, 570, vx[c] - 28, 570);
    b += text((vx[a] + vx[c]) / 2, 548, `source=${a + 1}, target=${c + 1}`, S({ anchor: "middle", mono: true, size: 18 }));
  });
  b += text(600, 636, "cost = panjang_m / (kecepatan_kmh / 3.6) detik;  jalan satu arah: reverse_cost = -1", S({ anchor: "middle", size: 21 }));
  b += text(600, 670, "Tanpa pemotongan, tidak ada simpul di n2 dan n4, jadi ambulans tidak bisa belok di sana.", S({ anchor: "middle", size: 21, weight: 700 }));
  return frame("Satu way OSM dengan lima node dipotong di dua persimpangan menjadi tiga ruas, lalu ujung ruas menjadi empat simpul dengan source dan target", 700, b, AH);
}

function penutupan() {
  let b = text(600, 58, "Menutup jalan tanpa mengubah tabel jalan", { size: 38, weight: 800, anchor: "middle" });
  b += node(190, 100, 330, 140, "tabel jalan", ["Jembatan Samudra (id 37)", "cost 45, reverse_cost 45"]);
  b += node(600, 100, 330, 140, "view ruas_aktif", ["CASE WHEN ada penutupan", "THEN -1 ELSE cost END"], M3);
  b += node(1010, 100, 330, 140, "tabel penutupan", ["jalan_id 37, alasan banjir", "mulai now(), selesai NULL"], M1);
  b += arrow(358, 170, 430, 170) + arrow(842, 170, 770, 170);
  b += text(600, 276, "Satu baris INSERT menutup, satu DELETE membuka; selesai bisa diisi supaya kedaluwarsa sendiri.", S({ anchor: "middle", size: 21 }));
  const peta = (x0, judul, rutePath, hijau, tutup, info) => {
    let s = box(x0, 310, 520, 360, { r: 16, sw: 3 }) + text(x0 + 260, 350, judul, { size: 24, weight: 800, anchor: "middle" });
    s += `<rect x="${x0 + 240}" y="370" width="42" height="280" fill="${BLUE}"/>`;
    s += line(x0 + 40, 440, x0 + 480, 440) + line(x0 + 40, 600, x0 + 480, 600) + line(x0 + 90, 400, x0 + 90, 640);
    s += text(x0 + 261, 392, "sungai", S({ anchor: "middle", size: 16 }));
    s += `<polyline points="${rutePath}" fill="none" stroke="#2f8f46" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += circle(x0 + 90, 600, 12, "#b3261e");
    s += box(x0 + hijau[0], hijau[1], 120, 34, { fill: "#ffffff", r: 8, sw: 3 }) + text(x0 + hijau[0] + 60, hijau[1] + 24, hijau[2], { size: 16, weight: 800, anchor: "middle" });
    if (tutup) s += `<line x1="${x0 + 240}" y1="440" x2="${x0 + 282}" y2="440" stroke="#b3261e" stroke-width="12"/>` + text(x0 + 261, 428, "ditutup", { size: 16, weight: 800, anchor: "middle", fill: "#b3261e" });
    s += text(x0 + 260, 662, info, S({ anchor: "middle", size: 19 }));
    return s;
  };
  b += peta(40, "Sebelum", `${40 + 90},600 ${40 + 90},440 ${40 + 440},440`, [370, 392, "RS Medika"], false, "lewat Jembatan Samudra: sekitar 160 detik");
  b += peta(640, "Sesudah jembatan ditutup", `${640 + 90},600 ${640 + 440},600`, [370, 556, "RS Bahari"], true, "memutar lewat Jembatan Selatan: sekitar 174 detik");
  return frame("Tabel jalan tidak berubah; view ruas_aktif memberi bobot -1 pada ruas yang ditutup sehingga rute berpindah dari jembatan atas ke jembatan bawah dan tujuan berganti rumah sakit", 700, b, AH);
}

const DIAGRAMS = { arsitektur, "graf-dari-osm": grafDariOsm, "penutupan-view": penutupan };
mkdirSync("public/studio/navigasi-ambulans-kota", { recursive: true });
for (const [name, draw] of Object.entries(DIAGRAMS)) {
  writeFileSync(`public/studio/navigasi-ambulans-kota/${name}.svg`, draw());
  console.log(name);
}
