// Diagrams for Studio Proyek "pelacakan-armada-realtime", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/pelacakan-armada-realtime.mjs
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


const mono = (x, y, s, o = {}) => text(x, y, s, { size: 19, weight: 600, mono: true, ...o });

// 1. Alur data dari perangkat sampai peta.
function alurData() {
  let b = text(600, 58, "Alur satu posisi: dari perangkat sampai marker di peta", { size: 38, weight: 800, anchor: "middle" });
  b += node(130, 130, 220, 130, "Perangkat", ["simulator Node", "tiap 1 detik"], M1);
  b += node(430, 130, 260, 130, "POST /api/posisi", ["header X-API-Key", "JSON: ts, lat, lon"], "#ffffff", false);
  b += node(780, 130, 260, 130, "API (Express 5)", ["batas laju, kunci,", "validasi, idempoten"], "#ffffff");
  b += arrow(242, 195, 298, 195) + arrow(562, 195, 648, 195);
  b += arrow(780, 262, 780, 330);
  b += box(60, 330, 1080, 250, { fill: M1, r: 18 });
  b += text(600, 372, "PostgreSQL + PostGIS (satu transaksi)", { size: 28, weight: 800, anchor: "middle" });
  b += node(240, 400, 280, 150, "posisi", ["append-only", "BRIN waktu + GiST"], "#ffffff");
  b += node(600, 400, 280, 150, "last_position", ["satu baris per", "perangkat"], "#ffffff");
  b += node(960, 400, 280, 150, "zona dan event", ["ST_Covers + keadaan", "sebelumnya + debounce"], M3);
  b += arrow(380, 475, 458, 475) + arrow(740, 475, 818, 475);
  b += arrow(960, 582, 960, 640) ;
  b += text(985, 618, "setelah COMMIT", S({ size: 20 }));
  b += node(960, 640, 280, 130, "hub WebSocket", ["siaran ke klien", "yang sudah login"], "#ffffff");
  b += arrow(818, 705, 722, 705);
  b += node(580, 640, 280, 130, "Browser (MapLibre)", ["interpolasi marker,", "jejak, panel event"], M3);
  b += arrow(332, 705, 436, 705);
  b += node(200, 640, 260, 130, "REST (admin)", ["riwayat, ringkasan,", "zona, armada"], "#ffffff");
  b += note(830, "Dua jalur ke browser: WebSocket untuk yang baru terjadi, REST untuk yang sudah lewat.");
  return frame("Alur data: perangkat mengirim POST ke API, API menyimpan ke PostGIS dalam satu transaksi, lalu hub WebSocket menyiarkan ke browser", 870, b, AH);
}

// 2. Skema tabel.
function skema() {
  let b = text(600, 58, "Skema database armada", { size: 40, weight: 800, anchor: "middle" });
  const tabel = (x, y, w, judul, baris, fill = "#ffffff") => {
    let s = box(x, y, w, 56 + baris.length * 34 + 14, { fill, r: 14 });
    s += text(x + w / 2, y + 40, judul, { size: 26, weight: 800, anchor: "middle" });
    s += line(x, y + 56, x + w, y + 56);
    baris.forEach((r, i) => { s += mono(x + 18, y + 90 + i * 34, r, { size: 18 }); });
    return s;
  };
  b += tabel(40, 110, 330, "perangkat", ["id  PK", "nama", "key_hash (SHA-256)", "aktif"], M1);
  b += tabel(430, 110, 360, "posisi  (append-only)", ["device_id + ts  PK", "geom  Point 4326", "kecepatan_kmh, arah", "BRIN(ts)  GiST(geom)"], M3);
  b += tabel(850, 110, 310, "last_position", ["device_id  PK", "ts, geom", "kecepatan_kmh, arah"]);
  b += tabel(40, 400, 330, "geofence", ["id  PK", "nama  UNIQUE", "geom  Polygon 4326", "GiST(geom)"]);
  b += tabel(430, 400, 360, "zone_state", ["device_id + zone_id  PK", "di_dalam  boolean", "hitungan  (debounce)"]);
  b += tabel(850, 400, 310, "geofence_event", ["id  PK", "device_id, zone_id", "jenis masuk/keluar", "ts, geom"], M3);
  b += note(634, "device_id di posisi, last_position, zone_state, dan geofence_event menunjuk ke perangkat; zone_id menunjuk ke geofence.", 400);
  b += note(676, "Kunci utama (device_id, ts) membuat pengiriman ulang aman: ON CONFLICT DO NOTHING.");
  b += note(710, "last_position menjawab 'di mana armada sekarang' tanpa memindai jutaan baris posisi.", 500);
  return frame("Skema enam tabel: perangkat, posisi, last_position, geofence, zone_state, geofence_event, beserta indeks BRIN dan GiST", 750, b, AH);
}

// 3. Geofence dengan debounce.
function geofence() {
  let b = text(600, 58, "Geofence: masuk dan keluar dengan debounce 2", { size: 40, weight: 800, anchor: "middle" });
  // zona
  b += box(430, 130, 340, 260, { fill: M1, r: 8, sw: 4 });
  b += text(600, 168, "Zona: Terminal Pusat", { size: 24, weight: 800, anchor: "middle" });
  const xs = [90, 250, 480, 600, 720, 960, 1100];
  const ys = [330, 300, 260, 250, 270, 300, 330];
  for (let i = 0; i < xs.length - 1; i++) b += line(xs[i], ys[i], xs[i + 1], ys[i + 1], "6 6");
  const dalam = [false, false, true, true, true, false, false];
  xs.forEach((x, i) => { b += circle(x, ys[i], 24, dalam[i] ? M3 : "#ffffff"); b += text(x, ys[i] + 8, String(i + 1), { size: 22, weight: 800, anchor: "middle" }); });
  // tabel keadaan
  const baris = [
    ["pembacaan", "1", "2", "3", "4", "5", "6", "7"],
    ["di dalam?", "tidak", "tidak", "YA", "YA", "YA", "tidak", "tidak"],
    ["hitungan", "0", "0", "1", "2", "0", "1", "2"],
    ["event", "", "", "", "MASUK", "", "", "KELUAR"],
  ];
  baris.forEach((r, ri) => {
    const y = 470 + ri * 52;
    b += box(60, y, 1080, 52, { fill: ri === 0 ? M1 : "#ffffff", r: 0, sw: 3 });
    r.forEach((c, ci) => {
      const x = ci === 0 ? 80 : 250 + (ci - 1) * 135;
      b += text(x, y + 35, c, { size: 22, weight: ri === 0 || ci === 0 || c === "MASUK" || c === "KELUAR" ? 800 : 500, anchor: ci === 0 ? "start" : "middle" });
    });
  });
  b += note(740, "Keadaan baru dipercaya setelah 2 pembacaan berturut-turut yang berbeda dari keadaan lama.");
  b += note(776, "GPS yang bergetar di tepi zona (dalam, luar, dalam, luar) tidak menghasilkan event.", 500);
  return frame("Titik GPS melintasi zona; tabel menunjukkan hitungan debounce dan event masuk pada pembacaan ke-4 serta keluar pada ke-7", 820, b, AH);
}

// 4. Deploy di VPS.
function deploy() {
  let b = text(600, 58, "Susunan di VPS", { size: 40, weight: 800, anchor: "middle" });
  b += node(130, 150, 220, 110, "Browser", ["peta admin"], M1);
  b += node(130, 330, 220, 110, "Simulator", ["di laptopmu"], M1);
  b += box(330, 110, 800, 520, { fill: "#ffffff", r: 20, sw: 4 });
  b += text(360, 150, "VPS: Docker Compose", S({ weight: 800, size: 24 }));
  b += node(520, 200, 220, 120, "web (Caddy)", ["80, 443", "sertifikat otomatis"], M3);
  b += node(850, 200, 220, 120, "api", ["Node 24", "127.0.0.1:3000"], "#ffffff");
  b += node(850, 440, 220, 120, "db", ["PostGIS 18-3.7", "127.0.0.1:5433"], M3);
  b += node(520, 460, 220, 90, "caddy_data", [], M1);
  b += node(1010, 570, 140, 60, "pgdata", [], M1);
  b += arrow(232, 220, 408, 250) + text(250, 200, "HTTPS + WSS", S({ size: 19, weight: 700 }));
  b += arrow(232, 380, 408, 290) + text(250, 424, "HTTPS POST", S({ size: 19, weight: 700 }));
  b += arrow(632, 260, 738, 260);
  b += arrow(850, 322, 850, 436);
  b += arrow(520, 322, 520, 456, { dash: "8 6" });
  b += arrow(930, 562, 980, 586, { dash: "8 6" });
  b += box(60, 660, 1080, 100, { r: 16, sw: 3 });
  b += text(90, 704, "Hanya port 22, 80, 443 yang terbuka. API dan database hanya di 127.0.0.1.", S({ weight: 800 }));
  b += text(90, 740, "Docker melewati ufw untuk port yang dipublikasikan, jadi pembatasan itu ada di compose.yaml.", S());
  return frame("VPS menjalankan Compose: Caddy di port 80 dan 443 meneruskan ke api, api bicara dengan db; browser dan simulator masuk lewat HTTPS", 800, b, AH);
}

const DIAGRAMS = { "alur-data": alurData, "skema-tabel": skema, "geofence-debounce": geofence, "deploy-vps-caddy": deploy };
mkdirSync("public/studio/pelacakan-armada-realtime", { recursive: true });
for (const [name, draw] of Object.entries(DIAGRAMS)) {
  writeFileSync(`public/studio/pelacakan-armada-realtime/${name}.svg`, draw());
  console.log(name);
}
