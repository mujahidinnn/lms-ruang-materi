// Diagrams for Studio Proyek "audit-keamanan-aplikasi-web", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/audit-keamanan-aplikasi-web.mjs
import { mkdirSync, writeFileSync } from "node:fs";

const INK = "#0f100d", M1 = "#e3edc8", M3 = "#b5d36f", PINK = "#f4b6c2";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const AH = '<marker id="ah" markerWidth="14" markerHeight="14" refX="11" refY="7" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L14 7L0 14z" fill="#0f100d"/></marker>';
const frame = (title, height, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ${height}" width="1200" height="${height}" role="img" aria-labelledby="t" font-family="system-ui, 'Segoe UI', Roboto, sans-serif">
<title id="t">${esc(title)}</title>
<defs>${AH}</defs>
<rect width="1200" height="${height}" fill="#ffffff"/>
${body}
</svg>
`;
const text = (x, y, s, { size = 24, weight = 500, anchor = "middle", mono = false } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${INK}"${mono ? ' font-family="ui-monospace, Menlo, Consolas, monospace"' : ""}>${esc(s)}</text>`;
const box = (x, y, w, h, { fill = "#ffffff", r = 14, sw = 4, dash } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const arrow = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="5" stroke-linecap="round" marker-end="url(#ah)"/>`;
const title = (s) => text(600, 62, s, { size: 36, weight: 800 });

function alurAudit() {
  let b = title("Alur audit: izin dulu, laporan terakhir");
  b += box(30, 100, 1140, 470, { dash: "14 12", r: 22 });
  b += text(600, 140, "Semua terjadi di dalam cakupan: 127.0.0.1, data palsu", { weight: 700 });
  const kartu = (x, y, no, judul, isi, fill) => box(x, y, 320, 150, { fill }) + text(x + 160, y + 52, `${no}. ${judul}`, { size: 28, weight: 800 }) + isi.map((s, i) => text(x + 160, y + 94 + i * 32, s, { size: 22 })).join("");
  b += kartu(70, 175, 1, "Cakupan", ["target, larangan,", "izin tertulis"], M3);
  b += kartu(440, 175, 2, "Dugaan", ["aset, peran,", "matriks akses"], "#ffffff");
  b += kartu(810, 175, 3, "Bukti", ["tes yang lulus bila", "celahnya ada"], PINK);
  b += kartu(810, 390, 4, "Perbaikan", ["akar masalah,", "bukan gejalanya"], "#ffffff");
  b += kartu(440, 390, 5, "Regresi", ["tes yang menjaga", "perbaikan di CI"], M1);
  b += kartu(70, 390, 6, "Laporan", ["temuan, skor CVSS 4.0,", "sisa risiko"], M3);
  b += arrow(394, 250, 436, 250) + arrow(764, 250, 806, 250) + arrow(970, 329, 970, 385) + arrow(806, 465, 764, 465) + arrow(436, 465, 394, 465);
  return frame("Enam tahap audit: cakupan, dugaan, bukti, perbaikan, regresi, laporan, semuanya di localhost", 600, b);
}

function petaLab() {
  let b = title("Peta lab dan tempat tiap dugaan diperiksa");
  b += box(30, 100, 1140, 600, { dash: "14 12", r: 22 });
  b += text(600, 140, "Komputermu sendiri (127.0.0.1). Tidak ada yang dibuka ke jaringan.", { weight: 700 });
  const klien = (y, a, c) => box(60, y, 250, 110, { fill: M1 }) + text(185, y + 48, a, { size: 26, weight: 800 }) + text(185, y + 82, c, { size: 21 });
  b += klien(220, "Browser, curl", "pemeriksaan manual") + klien(450, "node:test", "bukti dan regresi");
  b += box(400, 175, 530, 495) + text(665, 215, "Express: server.js", { size: 28, weight: 800 });
  b += text(665, 248, "pagar: header Host harus localhost", { size: 21 });
  const rute = (i, r, id) => {
    const y = 272 + i * 76;
    return box(425, y, 480, 62, { r: 10, sw: 3 }) + text(443, y + 39, r, { size: 21, weight: 700, anchor: "start", mono: true }) + box(765, y + 12, 128, 38, { fill: PINK, r: 8, sw: 2 }) + text(829, y + 38, id, { size: 19, weight: 800 });
  };
  b += rute(0, "POST /masuk", "F-05, F-06") + rute(1, "GET /alat?q=", "F-02, F-03") + rute(2, "GET /pinjaman/:id", "F-01, F-03") + rute(3, "/petugas/pinjaman", "F-03, F-04") + rute(4, "semua respons", "F-05");
  b += box(990, 330, 150, 190, { fill: M3 }) + text(1065, 405, "SQLite", { size: 26, weight: 800 }) + text(1065, 440, "di memori", { size: 20 }) + text(1065, 470, "data palsu", { size: 20 });
  b += arrow(314, 275, 395, 340) + arrow(314, 505, 395, 440) + arrow(934, 425, 984, 425);
  return frame("Browser dan tes hanya bicara ke server Express di 127.0.0.1 yang memakai SQLite di memori; tiap rute ditandai nomor temuan", 730, b);
}

function duaArah() {
  let b = title("Dua jenis tes dengan arah yang berlawanan");
  b += text(540, 135, "Kode rentan (tag rentan)", { size: 26, weight: 800 }) + text(940, 135, "Kode diperbaiki (main)", { size: 26, weight: 800 });
  const baris = (y, nama, arti, a, c) =>
    text(40, y + 55, nama, { size: 28, weight: 800, anchor: "start", mono: true }) + text(40, y + 92, arti, { size: 21, anchor: "start" }) +
    [[360, a], [760, c]].map(([x, [lulus, ket]]) => box(x, y, 360, 130, { fill: lulus ? M3 : PINK }) + text(x + 180, y + 58, lulus ? "LULUS" : "GAGAL", { size: 34, weight: 800 }) + text(x + 180, y + 98, ket, { size: 22 })).join("");
  b += baris(160, "bukti/", "lulus = celah ada", [true, "celah berhasil direproduksi"], [false, "celah sudah tertutup"]);
  b += baris(320, "test/", "lulus = aman", [false, "F-01 sampai F-05 merah"], [true, "ditolak, fitur sah jalan"]);
  b += text(600, 500, "CI hanya menjalankan test/. bukti/ disimpan sebagai catatan reproduksi.", { weight: 700 });
  return frame("Tes bukti lulus hanya pada kode rentan, tes regresi lulus hanya pada kode yang diperbaiki", 530, b);
}

const out = new URL("../../public/studio/audit-keamanan-aplikasi-web/", import.meta.url);
mkdirSync(out, { recursive: true });
for (const [nama, gambar] of [["alur-audit", alurAudit], ["peta-lab", petaLab], ["dua-arah-tes", duaArah]]) writeFileSync(new URL(`${nama}.svg`, out), gambar());
