// Diagrams for Studio Proyek "pemendek-tautan-go", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/pemendek-tautan-go.mjs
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

function kontrak() {
  let b = text(600, 62, "Kontrak API pemendek tautan", { size: 40, weight: 800, anchor: "middle" });
  b += text(60, 120, "Method", S({ weight: 800 })) + text(210, 120, "Path", S({ weight: 800 })) + text(560, 120, "API key", S({ weight: 800 })) + text(710, 120, "Sukses", S({ weight: 800 })) + text(900, 120, "Gagal", S({ weight: 800 }));
  const rows = [
    ["GET", "/health", false, "200", "500"],
    ["POST", "/api/links", true, "201 + Location", "400 401 409 413 422"],
    ["GET", "/api/links?limit=", true, "200 (array)", "400 401"],
    ["GET", "/api/links/{code}", true, "200", "401 404"],
    ["DELETE", "/api/links/{code}", true, "204", "401 404"],
    ["GET", "/{code}", false, "302 + Location", "404"],
  ];
  rows.forEach(([m, p, key, ok, err], i) => {
    const y = 140 + i * 66;
    b += box(40, y, 1120, 56, { r: 12, sw: 3 });
    b += box(52, y + 10, 130, 36, { fill: m === "GET" ? M1 : M3, r: 10, sw: 3 }) + text(117, y + 36, m, { size: 20, weight: 800, anchor: "middle", mono: true });
    b += text(210, y + 37, p, { size: 23, mono: true });
    if (key) b += box(560, y + 10, 100, 36, { fill: INK, r: 10, sw: 3 }) + text(610, y + 36, "wajib", { size: 20, weight: 800, anchor: "middle", fill: "#ffffff" });
    else b += text(610, y + 36, "publik", S({ anchor: "middle" }));
    b += text(710, y + 37, ok, S({ weight: 700 })) + text(900, y + 37, err, S());
  });
  b += note(580, 'Bentuk error selalu sama: { "error": "pesan" }');
  b += box(40, 615, 1120, 240, { fill: M1, r: 18 });
  b += text(70, 660, "Tabel links", { size: 28, weight: 800 });
  [["code", "TEXT", "PRIMARY KEY: alias pilihan atau 7 karakter acak"], ["url", "TEXT", "NOT NULL: hanya http atau https"], ["hits", "INTEGER", "NOT NULL DEFAULT 0: naik tiap pengalihan"], ["created_at", "INTEGER", "NOT NULL: waktu Unix"]].forEach(([n, t, c], i) => {
    const y = 710 + i * 40;
    b += text(70, y, n, { size: 22, weight: 800, mono: true }) + text(260, y, t, { size: 22, weight: 500, mono: true }) + text(430, y, c, S());
  });
  return frame("Kontrak API pemendek tautan: enam endpoint, mana yang butuh API key, status sukses dan gagal, serta kolom tabel links", 885, b);
}

function alur() {
  let b = text(600, 62, "Perjalanan sebuah request", { size: 40, weight: 800, anchor: "middle" });
  b += box(300, 110, 860, 600, { fill: M1, r: 22 }) + text(330, 152, "catat: mencatat method, path, status, durasi", S({ weight: 800 }));
  b += node(140, 350, 220, 120, "Klien", ["curl, browser"]);
  b += node(470, 350, 220, 120, "ServeMux", ["pilih route"], M3);
  b += node(780, 200, 260, 130, "wajibKunci", ["cek Bearer"]);
  b += node(780, 520, 260, 130, "alihkan", ["GET /{code}"], "#ffffff");
  b += node(1050, 350, 180, 120, "Store", ["SQLite"], M3);
  b += arrow(252, 410, 352, 410);
  b += arrow(540, 346, 642, 275) + text(480, 270, "/api/...", { size: 22, weight: 700, mono: true });
  b += arrow(540, 476, 642, 575) + text(490, 560, "/{code}", { size: 22, weight: 700, mono: true });
  b += arrow(914, 268, 1030, 342) + text(920, 250, "kunci benar", S({ weight: 700 }));
  b += arrow(914, 585, 1030, 478) + text(1010, 560, "hits + 1", S({ weight: 700 }));
  b += arrow(780, 334, 780, 410, { dash: "10 8" }) + text(780, 448, "kunci salah: 401", S({ anchor: "middle", weight: 700 }));
  b += note(760, "Log membungkus semua route. API key hanya menjaga route di bawah /api.");
  b += note(796, "/health juga publik dan langsung dijawab setelah database disapa.");
  return frame("Request masuk dibungkus middleware log, lalu router memilih: route di bawah /api melewati pemeriksaan API key, sedangkan pengalihan tautan terbuka untuk umum", 830, b, AH);
}

function deploy() {
  let b = text(600, 62, "Pemendek tautan di Render", { size: 40, weight: 800, anchor: "middle" });
  b += node(150, 130, 240, 120, "GitHub", ["pemendek-tautan"]);
  b += node(150, 330, 240, 120, "Pemilik", ["dengan API key"]);
  b += node(150, 500, 240, 120, "Pengunjung", ["membuka /ujian"]);
  b += box(430, 110, 730, 530, { fill: M3, r: 22 }) + text(460, 154, "Render Web Service (Go)", { size: 28, weight: 800 });
  [["Build", "go build ... -o app"], ["Start", "./app"], ["Env", "API_KEY"], ["Otomatis", "PORT, RENDER_EXTERNAL_URL"], ["Health", "/health"]].forEach(([k, v], i) => {
    b += text(460, 210 + i * 46, k, S({ weight: 800 })) + text(620, 210 + i * 46, v, { size: 22, weight: 500, mono: true });
  });
  b += box(460, 450, 670, 160, { r: 16, sw: 3 }) + text(795, 495, "links.db di disk sementara", { size: 26, weight: 800, anchor: "middle" });
  b += text(795, 535, "Paket gratis: hilang saat deploy, restart, atau tidur.", S({ anchor: "middle" }));
  b += text(795, 572, "Agar awet: persistent disk (berbayar) + DB_PATH.", S({ anchor: "middle" }));
  b += arrow(274, 190, 422, 190) + text(345, 176, "push", S({ anchor: "middle", weight: 700 }));
  b += arrow(274, 390, 422, 390) + text(345, 374, "HTTPS", S({ anchor: "middle", weight: 700 }));
  b += arrow(274, 560, 422, 560) + text(345, 544, "HTTPS", S({ anchor: "middle", weight: 700 }));
  return frame("Kode di GitHub dibangun Render menjadi biner Go; pemilik dan pengunjung mengaksesnya lewat HTTPS; berkas SQLite berada di disk sementara pada paket gratis", 670, b, AH);
}

const DIAGRAMS = { "kontrak-api": kontrak, "alur-request": alur, "deploy-render": deploy };
mkdirSync("public/studio/pemendek-tautan-go", { recursive: true });
for (const [name, draw] of Object.entries(DIAGRAMS)) {
  writeFileSync(`public/studio/pemendek-tautan-go/${name}.svg`, draw());
  console.log(name);
}
