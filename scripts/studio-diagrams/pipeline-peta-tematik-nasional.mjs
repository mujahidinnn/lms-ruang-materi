// Diagram untuk Studio Proyek "pipeline-peta-tematik-nasional", tampilan sama dengan scripts/praktik.mjs.
//   node scripts/studio-diagrams/pipeline-peta-tematik-nasional.mjs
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
const node = (x, y, w, h, title, lines = [], fill = "#ffffff", mono = false) =>
  box(x - w / 2, y, w, h, { fill, r: 16 }) + text(x, y + 40, title, { size: 26, weight: 800, anchor: "middle" }) +
  lines.map((l, i) => text(x, y + 76 + i * 30, l, S({ anchor: "middle", mono }))).join("");

function alur() {
  let b = text(600, 58, "Dari GeoJSON sampai peta: satu fungsi tile, dua cara menyajikan", { size: 36, weight: 800, anchor: "middle" });
  b += node(140, 90, 230, 130, "GeoJSON", ["2.394 kecamatan", "data fiktif"]);
  b += node(440, 90, 250, 130, "PostGIS", ["bersihkan, gabung,", "generalisasi"], M3);
  b += node(760, 90, 260, 130, "tile_tematik()", ["ST_AsMVT per", "z / x / y"], M1, true);
  b += node(1060, 90, 220, 130, "MapLibre", ["style, legenda,", "hover, popup"]);
  b += arrow(255, 155, 311, 155) + arrow(565, 155, 626, 155) + arrow(890, 155, 946, 155);
  // bus dari tile_tematik ke tiga jalur
  const bus = `<polyline points="760,222 760,262 60,262 60,780" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-dasharray="10 8"/>`;
  b += bus;
  const baris = (y, judul, kotak) => {
    let r = text(100, y - 8, judul, { size: 24, weight: 800 });
    r += `<line x1="60" y1="${y + 60}" x2="150" y2="${y + 60}" stroke="${INK}" stroke-width="5" stroke-dasharray="10 8" marker-end="url(#ah)"/>`;
    kotak.forEach(([cx, w, t, l, f, mono], i) => {
      r += node(cx, y, w, 120, t, l, f, mono);
      if (i > 0) { const [pcx, pw] = kotak[i - 1]; r += arrow(pcx + pw / 2 + 4, y + 60, cx - w / 2 - 6, y + 60); }
    });
    return r;
  };
  b += baris(320, "Jalur statis (pra-generate)", [[300, 300, "buat-tile.mjs", ["semua tile z0-9, gzip,", "ke MBTiles"], "#ffffff"], [680, 260, "PMTiles", ["satu berkas, Range"], M3], [1010, 300, "Caddy / R2 + CDN", ["file statis, di-cache"], M1]]);
  b += baris(520, "Jalur dinamis (on-demand)", [[300, 300, "Martin", ["fungsi jadi tile,", "ETag, cache memori"], M3], [680, 260, "Caddy /martin", ["reverse proxy"], M1]]);
  b += baris(720, "Jalur kedua: Tippecanoe", [[300, 300, "GeoJSONSeq", ["geometri asli dari PostGIS"], "#ffffff"], [680, 260, "tippecanoe", ["detect-shared-borders"], M1], [1010, 300, "tippecanoe.pmtiles", ["sama dengan jalur statis"], M3]]);
  b += box(40, 880, 1120, 66, { r: 14, sw: 3 }) + text(600, 922, "Peta tidak peduli tile datang dari berkas statis atau dari Martin.", S({ anchor: "middle", weight: 700 }));
  return frame("Alur pipeline: GeoJSON ke PostGIS, fungsi tile_tematik, lalu PMTiles statis lewat Caddy atau R2, atau Martin on-demand, ke peta MapLibre; Tippecanoe sebagai jalur kedua", 980, b, AH);
}

function layerZoom() {
  let b = text(600, 58, "Detail bergantung zoom: tiga layer, saling memudar", { size: 38, weight: 800, anchor: "middle" });
  const X0 = 150, W = 960, Z = 10; // zoom 0..10 -> lebar
  const x = (z) => X0 + (W * z) / Z;
  for (let z = 0; z <= Z; z++) b += `<line x1="${x(z)}" y1="130" x2="${x(z)}" y2="470" stroke="#d9dccf" stroke-width="2"/>` + text(x(z), 112, `z${z}`, S({ anchor: "middle", mono: true, size: 20 }));
  const bar = (y, z0, z1, f0, f1, nama, info, fill) => {
    let s = `<defs><linearGradient id="g${y}" x1="0" x2="1"><stop offset="0" stop-color="${fill}" stop-opacity="${f0}"/><stop offset="0.18" stop-color="${fill}"/><stop offset="0.82" stop-color="${fill}"/><stop offset="1" stop-color="${fill}" stop-opacity="${f1}"/></linearGradient></defs>`;
    s += `<rect x="${x(z0)}" y="${y}" width="${x(z1) - x(z0)}" height="64" rx="12" fill="url(#g${y})" stroke="${INK}" stroke-width="4"/>`;
    s += text(x(z0) - 14, y + 40, nama, { size: 26, weight: 800, anchor: "end" });
    s += text((x(z0) + x(z1)) / 2, y + 40, info, S({ anchor: "middle", weight: 700 }));
    return s;
  };
  b += bar(150, 0, 5.5, 1, 0, "provinsi", "9 wilayah, toleransi 0,08", M3);
  b += bar(250, 4, 8, 0, 0, "kabupaten", "99 wilayah, toleransi 0,03", M3);
  b += bar(350, 7, 10, 0, 1, "kecamatan", "2.394 wilayah, toleransi 0,015", M3);
  b += text(600, 460, "zoom 4 - 5,5: provinsi memudar, kabupaten menguat; zoom 7 - 8: kabupaten memudar, kecamatan menguat (fill-opacity memakai interpolate dengan zoom)", S({ anchor: "middle", size: 21 }));
  b += box(60, 500, 1080, 150, { r: 16, sw: 3 });
  b += text(90, 545, "Aturan yang dijaga:", S({ weight: 800 }));
  b += text(90, 582, "1. Tile tiap layer hanya dibuat di rentang zoomnya, di fungsi tile_tematik dan di metadata.", S({ size: 21 }));
  b += text(90, 614, "2. Layer di style memakai minzoom/maxzoom yang sama, ditambah pudar sebagai transisi.", S({ size: 21 }));
  b += text(90, 646, "3. Anggaran: tile terbesar tidak boleh melewati 64 KB, dan itu diuji otomatis.", S({ size: 21 }));
  return frame("Layer provinsi untuk zoom 0 sampai 5, kabupaten untuk zoom 4 sampai 8, kecamatan untuk zoom 7 ke atas; rentang yang tumpang tindih dipakai untuk transisi memudar", 690, b, AH);
}

function rangeRequest() {
  let b = text(600, 58, "PMTiles di CDN: satu berkas, banyak permintaan Range kecil", { size: 36, weight: 800, anchor: "middle" });
  b += node(180, 100, 280, 120, "Browser", ["MapLibre + pmtiles.js"], M1);
  b += node(600, 100, 300, 120, "CDN / edge", ["menyimpan potongan", "berkas per Range"], "#ffffff");
  b += node(1010, 100, 250, 120, "Penyimpanan", ["tematik.pmtiles", "2,0 MB"], M3);
  const rows = [
    ["1", "bytes=0-16383", "header + direktori akar", 280],
    ["2", "bytes=<daun>", "direktori daun (bila ada)", 350],
    ["3", "bytes=<tile>", "isi satu tile (gzip MVT)", 420],
  ];
  for (const [n, r, ket, y] of rows) {
    b += arrow(350, y, 450, y) + arrow(750, y, 880, y, { dash: "10 8" });
    b += text(60, y + 8, n, { size: 30, weight: 800 }) + text(100, y + 8, r, S({ mono: true, size: 20 }));
    b += text(600, y - 14, ket, S({ anchor: "middle", size: 21 }));
  }
  b += box(60, 490, 1080, 180, { r: 16, sw: 3 });
  b += text(90, 535, "Yang membuat ini jalan:", S({ weight: 800 }));
  b += text(90, 572, "Server menjawab 206 Partial Content + Content-Range, dan Accept-Ranges: bytes.", S({ size: 21 }));
  b += text(90, 604, "CORS mengizinkan header Range dan memaparkan ETag dan Content-Range.", S({ size: 21 }));
  b += text(90, 636, "ETag/If-Match menjaga: kalau arsip diganti di tengah jalan, pustaka memuat ulang direktori, bukan membaca tile campuran.", S({ size: 21 }));
  return frame("Browser meminta potongan byte tertentu dari satu berkas PMTiles: header, direktori, lalu tile; CDN dapat menyimpan tiap potongan", 710, b, AH);
}

// Angka dari hasil `npm run ukur` pada data proyek ini (lihat langkah pengukuran).
const UKURAN = {
  zoom: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  tile: [1, 2, 2, 4, 6, 10, 25, 88, 279, 962],
  kb: [2.2, 4, 4.2, 5.4, 35, 38.5, 41.8, 450, 608.5, 814.3],
  mentah: [3.1, 7.9, 11.8, 17.4, 53.4, 61.3, 72.1, 514.9, 701.9, 962.9],
};

function ukuran() {
  let b = text(600, 58, "Ukuran tile per zoom: sesudah generalisasi vs data asli", { size: 36, weight: 800, anchor: "middle" });
  const X0 = 110, Y0 = 560, H = 380, W = 1000, MAKS = 1000;
  const y = (v) => Y0 - (v / MAKS) * H;
  for (const v of [0, 250, 500, 750, 1000]) b += `<line x1="${X0}" y1="${y(v)}" x2="${X0 + W}" y2="${y(v)}" stroke="#d9dccf" stroke-width="2"/>` + text(X0 - 12, y(v) + 7, `${v}`, S({ anchor: "end", size: 20, mono: true }));
  b += text(40, 130, "KB per zoom (gzip)", S({ weight: 800, size: 22 }));
  UKURAN.zoom.forEach((z, i) => {
    const gx = X0 + 20 + i * 98;
    b += `<rect x="${gx}" y="${y(UKURAN.mentah[i])}" width="36" height="${Y0 - y(UKURAN.mentah[i])}" fill="#ffffff" stroke="${INK}" stroke-width="3"/>`;
    b += `<rect x="${gx + 40}" y="${y(UKURAN.kb[i])}" width="36" height="${Y0 - y(UKURAN.kb[i])}" fill="${M3}" stroke="${INK}" stroke-width="3"/>`;
    b += text(gx + 38, Y0 + 32, `z${z}`, S({ anchor: "middle", mono: true, size: 20 }));
    b += text(gx + 38, Y0 + 60, `${UKURAN.tile[i]} tile`, S({ anchor: "middle", size: 16 }));
  });
  b += `<rect x="760" y="110" width="26" height="26" fill="#ffffff" stroke="${INK}" stroke-width="3"/>` + text(796, 131, "data asli", S({ size: 21 }));
  b += `<rect x="920" y="110" width="26" height="26" fill="${M3}" stroke="${INK}" stroke-width="3"/>` + text(956, 131, "tergeneralisasi", S({ size: 21 }));
  b += text(600, 660, "Zoom 0-6 (tile kecil): hemat 30-70 persen. Zoom 7-9 (tile berat): hemat 12-15 persen.", S({ anchor: "middle", size: 21 }));
  b += text(600, 692, "Biaya terbesar ada di tingkat kecamatan: di zoom 7-9 hampir seluruh byte berasal dari layer itu.", S({ anchor: "middle", size: 21 }));
  return frame("Grafik batang ukuran total tile per zoom, data asli dibanding tergeneralisasi; hemat relatif terbesar di zoom rendah, ukuran terbesar di zoom 7 sampai 9", 730, b, AH);
}

const DIAGRAMS = { "alur-pipeline": alur, "layer-per-zoom": layerZoom, "range-request": rangeRequest, "ukuran-per-zoom": ukuran };
mkdirSync("public/studio/pipeline-peta-tematik-nasional", { recursive: true });
for (const [name, draw] of Object.entries(DIAGRAMS)) {
  writeFileSync(`public/studio/pipeline-peta-tematik-nasional/${name}.svg`, draw());
  console.log(name);
}
