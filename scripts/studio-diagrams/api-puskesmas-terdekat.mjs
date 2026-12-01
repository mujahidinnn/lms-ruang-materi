// Diagrams for Studio Proyek "api-puskesmas-terdekat", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/api-puskesmas-terdekat.mjs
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

function lonLat() {
  let b = text(600, 62, "Koordinat: urutan dan dua tipe", { size: 40, weight: 800, anchor: "middle" });
  // Left: axes with a point
  b += box(40, 110, 520, 420, { fill: M1, r: 18 });
  b += text(300, 156, "Urutan GeoJSON dan PostGIS: [lon, lat]", { size: 25, weight: 800, anchor: "middle" });
  b += arrow(110, 470, 510, 470) + text(500, 506, "x = lon (barat ke timur)", S({ anchor: "end" }));
  b += arrow(110, 470, 110, 190) + text(128, 214, "y = lat", S());
  b += circle(360, 330, 14, M3);
  b += line(110, 330, 360, 330, "8 8") + line(360, 330, 360, 470, "8 8");
  b += text(400, 306, "(110.3528, -7.789)", { size: 19, weight: 600, mono: true, anchor: "end" });
  b += text(122, 322, "lat", S({ mono: true }));
  b += text(300, 566, "ST_MakePoint(lon, lat)", { size: 19, weight: 600, anchor: "middle", mono: true });
  b += text(300, 592, "ST_MakeEnvelope(barat, selatan, timur, utara)", { size: 19, weight: 600, anchor: "middle", mono: true });
  // Right: geometry vs geography
  b += box(600, 110, 560, 200, { r: 18 });
  b += text(880, 154, "geometry (bidang datar)", { size: 26, weight: 800, anchor: "middle" });
  b += text(880, 196, "jarak dalam DERAJAT", S({ anchor: "middle" }));
  b += text(880, 232, "cepat, fungsi paling lengkap", S({ anchor: "middle" }));
  b += text(880, 280, "geom <-> titik, geom && kotak", { size: 21, weight: 600, anchor: "middle", mono: true });
  b += box(600, 340, 560, 200, { fill: M3, r: 18 });
  b += text(880, 384, "geography (permukaan bumi)", { size: 26, weight: 800, anchor: "middle" });
  b += text(880, 426, "jarak dalam METER", S({ anchor: "middle" }));
  b += text(880, 462, "sedikit lebih mahal dihitung", S({ anchor: "middle" }));
  b += text(880, 510, "ST_Distance(geom::geography, ...)", { size: 21, weight: 600, anchor: "middle", mono: true });
  b += arrow(880, 312, 880, 336) ;
  b += text(900, 330, "::geography", { size: 18, weight: 600, mono: true });
  b += note(640, "Simpan sebagai geometry SRID 4326, ubah ke geography saat butuh meter.");
  return frame("Titik di sumbu x lon dan y lat dengan urutan lon lalu lat, serta perbandingan tipe geometry (derajat) dan geography (meter)", 680, b, AH);
}

function skemaEndpoint() {
  let b = text(600, 62, "Kontrak API Puskesmas Terdekat", { size: 40, weight: 800, anchor: "middle" });
  b += text(60, 120, "Metode", S({ weight: 800 })) + text(190, 120, "Path", S({ weight: 800 })) + text(560, 120, "Teknik PostGIS", S({ weight: 800 })) + text(1000, 120, "Indeks", S({ weight: 800 }));
  const rows = [
    ["/puskesmas/terdekat?lat&lon&n", "ORDER BY geom::geography <-> titik", "GiST geography"],
    ["/puskesmas?bbox=b,s,t,u", "geom && ST_MakeEnvelope(...)", "GiST geometry"],
    ["/puskesmas/radius?lat&lon&meter", "ST_DWithin(geography, titik, meter)", "GiST geography"],
    ["/kecamatan/:id/puskesmas", "JOIN ON ST_Intersects(k.geom, p.geom)", "GiST geometry"],
    ["/kecamatan", "ST_AsGeoJSON(geom, 5)", "-"],
  ];
  rows.forEach(([p, t, ix], i) => {
    const y = 140 + i * 66;
    b += box(40, y, 1120, 56, { r: 12, sw: 3 });
    b += box(52, y + 10, 100, 36, { fill: M1, r: 10, sw: 3 }) + text(102, y + 36, "GET", { size: 20, weight: 800, anchor: "middle", mono: true });
    b += text(172, y + 36, p, { size: 20, weight: 600, mono: true }) + text(560, y + 36, t, { size: 17, weight: 500, mono: true }) + text(1000, y + 36, ix, S({ size: 20 }));
  });
  b += note(520, "Semua jawaban: FeatureCollection GeoJSON (RFC 7946). Error: 400 input tidak valid, 404 tidak ada.");
  b += box(40, 560, 540, 270, { fill: M1, r: 18 });
  b += text(70, 604, "Tabel puskesmas", { size: 28, weight: 800 });
  [["id", "integer, identity, PK"], ["nama", "text NOT NULL"], ["kecamatan", "text NOT NULL"], ["geom", "geometry(Point, 4326)"]].forEach(([n, t], i) => {
    b += text(70, 652 + i * 44, n, { size: 22, weight: 800, mono: true }) + text(220, 652 + i * 44, t, { size: 21, weight: 500, mono: true });
  });
  b += box(620, 560, 540, 270, { fill: M3, r: 18 });
  b += text(650, 604, "Tabel kecamatan", { size: 28, weight: 800 });
  [["id", "integer, identity, PK"], ["nama", "text NOT NULL UNIQUE"], ["geom", "geometry(MultiPolygon, 4326)"]].forEach(([n, t], i) => {
    b += text(650, 652 + i * 44, n, { size: 22, weight: 800, mono: true }) + text(760, 652 + i * 44, t, { size: 21, weight: 500, mono: true });
  });
  b += text(650, 800, "indeks GiST di setiap kolom geom", S({ weight: 700 }));
  return frame("Empat endpoint utama beserta teknik PostGIS dan indeksnya, serta dua tabel puskesmas dan kecamatan", 860, b);
}

function alurPermintaan() {
  let b = text(600, 62, "Satu request, dari URL sampai GeoJSON", { size: 40, weight: 800, anchor: "middle" });
  const steps = [
    [150, "Klien", ["GET /puskesmas/terdekat", "?lat=-7.7891&lon=110.3529"], "#ffffff"],
    [450, "validasi.js", ["lat -90..90, lon -180..180", "n 1..20", "salah -> 400"], M1],
    [750, "rute.js + pg", ["SQL tetap, nilai di $1 $2 $3", "ST_MakePoint(lon, lat)"], M1],
    [1050, "PostGIS", ["indeks GiST", "urut menurut <->", "LIMIT n"], M3],
  ];
  steps.forEach(([x, t, ls, f]) => { b += node(x, 130, 270, 170, t, ls, f).replace(/font-size="22"/g, 'font-size="18"'); });
  for (let i = 0; i < 3; i++) b += arrow(150 + i * 300 + 138, 215, 150 + (i + 1) * 300 - 138, 215);
  b += node(750, 430, 270, 130, "geojson.js", ["baris -> Feature", "FeatureCollection"], M1);
  b += node(300, 430, 300, 130, "Klien menerima", ["200 application/geo+json", "[lon, lat] + jarak_m"], "#ffffff");
  b += arrow(1050, 300, 880, 430) + arrow(615, 495, 455, 495);
  b += box(60, 620, 1080, 130, { r: 16, sw: 3, fill: "#ffffff" });
  b += text(90, 664, "Dua pagar terhadap injeksi SQL", S({ weight: 800 }));
  b += text(90, 702, "1. validasi.js menolak apa pun yang bukan angka dalam rentang.", S());
  b += text(90, 736, "2. Nilai pemakai tidak pernah ditempel ke teks SQL, hanya lewat parameter terikat.", S());
  b += note(800, "Error tak terduga: dicatat di log server, pemakai hanya melihat 500 \"Kesalahan di server\".", 500);
  return frame("Alur request: klien, validasi, query berparameter ke PostGIS dengan indeks GiST, lalu pembungkus GeoJSON dan jawaban", 830, b, AH);
}

function deployVps() {
  let b = text(600, 62, "API Puskesmas di VPS: Compose dan Caddy", { size: 40, weight: 800, anchor: "middle" });
  b += node(150, 150, 240, 130, "Pemakai", ["peta, curl,", "aplikasi lain"]);
  b += box(330, 100, 800, 590, { r: 22, sw: 4, fill: "#ffffff" }) + text(350, 140, "VPS (Ubuntu + Docker)", S({ weight: 800 }));
  b += node(480, 190, 220, 120, "Caddy", ["HTTPS otomatis", "port 80 dan 443"], M3);
  b += box(640, 330, 460, 215, { fill: M1, r: 18, sw: 3 }) + text(660, 366, "Jaringan Compose", S({ weight: 800 }));
  b += node(760, 390, 200, 120, "api", ["Node + Express", "mem_limit 128m"], "#ffffff");
  b += node(1000, 390, 200, 120, "db", ["PostGIS 18-3.7", "mem_limit 256m"], M3);
  b += arrow(272, 200, 366, 230) + text(280, 192, "HTTPS", S({ weight: 700 }));
  b += arrow(530, 312, 720, 390) + text(350, 384, "127.0.0.1:3000", S({ size: 18, mono: true }));
  b += arrow(862, 450, 898, 450);
    b += node(1000, 580, 200, 70, "volume pgdata", [], M1);
  b += arrow(1000, 512, 1000, 576, { dash: "8 6" });
  b += box(60, 720, 1080, 120, { r: 16, sw: 3 });
  b += text(90, 764, "Hanya 22, 80, 443 yang terbuka ke internet.", S({ weight: 800 }));
  b += text(90, 802, "Database terikat 127.0.0.1:5433, API terikat 127.0.0.1:3000 di belakang Caddy.", S());
  return frame("Susunan di VPS: pemakai ke Caddy lewat HTTPS, Caddy ke container api, api ke container db di jaringan Compose dengan volume pgdata", 870, b, AH);
}

// Catatan: kolom kecamatan di puskesmas hanya berisi nama menurut sumber data.
const DIAGRAMS = { "lon-lat-geography": lonLat, "skema-dan-endpoint": skemaEndpoint, "alur-permintaan": alurPermintaan, "deploy-compose-vps": deployVps };
mkdirSync("public/studio/api-puskesmas-terdekat", { recursive: true });
for (const [name, draw] of Object.entries(DIAGRAMS)) {
  writeFileSync(`public/studio/api-puskesmas-terdekat/${name}.svg`, draw());
  console.log(name);
}
