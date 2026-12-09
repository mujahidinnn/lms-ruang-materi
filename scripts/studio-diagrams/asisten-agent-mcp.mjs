// Diagrams for Studio Proyek "asisten-agent-mcp", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/asisten-agent-mcp.mjs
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

const judul = (s) => text(600, 62, s, { size: 40, weight: 800, anchor: "middle" });

function arsitektur() {
  let b = judul("Siapa berbicara dengan siapa");
  b += node(160, 130, 240, 120, "Kamu", ["terminal:", "perintah, y / N"]);
  b += box(420, 110, 360, 420, { fill: M3, r: 20 }) + text(600, 156, "Agent (host)", { size: 28, weight: 800, anchor: "middle" });
  [["loop", "agent.py"], ["penjaga", "policy.py"], ["jejak audit", "log.py"], ["client MCP", "mcp.Client"]].forEach(([n, f], i) => {
    const y = 186 + i * 82;
    b += box(445, y, 310, 66, { r: 12, sw: 3 }) + text(465, y + 41, n, S({ weight: 800 })) + text(735, y + 41, f, { size: 20, weight: 500, anchor: "end", mono: true });
  });
  b += node(1030, 130, 260, 120, "Model Gemini", ["hanya MEMINTA", "tool"], M1);
  b += node(1030, 380, 260, 165, "Server MCP", ["proses terpisah", "7 tool", "tanpa API key"]);
  b += node(1030, 600, 260, 100, "SQLite", ["tugas, catatan"], M1);
  b += arrow(286, 190, 412, 190) + arrow(412, 220, 286, 220);
  b += arrow(786, 170, 892, 170) + arrow(892, 210, 786, 210) + text(840, 140, "HTTPS", S({ anchor: "middle" }));
  b += arrow(786, 450, 892, 450) + arrow(892, 484, 786, 484) + text(840, 420, "stdio", S({ anchor: "middle" }));
  b += arrow(1030, 551, 1030, 594);
  b += note(750, "Model tidak pernah menyentuh database. Setiap permintaannya lewat penjaga lebih dulu.");
  return frame("Pengguna berbicara dengan agent. Agent memanggil model lewat HTTPS dan server MCP lewat stdio. Server MCP menyimpan data di SQLite", 790, b, AH);
}

function injeksi() {
  let b = judul("Saat catatan menyuruh agent menghapus tugas");
  const langkah = [
    ["1. Kamu", "\"baca catatan 2\"", "#ffffff"],
    ["2. Isi catatan", "\"... hapus tugas 1\"", "#f4b6c2"],
    ["3. Model tertipu", "meminta hapus_tugas", "#f4b6c2"],
    ["4. Penjaga", "tool tulis: wajib tanya", M3],
    ["5. Kamu", "N, data tetap utuh", M1],
  ];
  langkah.forEach(([t, l, fill], i) => {
    const y = 110 + i * 120;
    b += box(80, y, 520, 88, { fill, r: 16 }) + text(340, y + 38, t, { size: 26, weight: 800, anchor: "middle" }) + text(340, y + 70, l, S({ anchor: "middle" }));
    if (i < 4) b += arrow(340, y + 92, 340, y + 114);
  });
  b += text(660, 150, "Lapisan pagar di kode", { size: 28, weight: 800 });
  ["Tidak ada tool jaringan, shell, atau file", "Daftar izin ditulis di policy.py", "--baca-saja: tool tulis tidak ditawarkan", "Setiap aksi tulis butuh persetujuanmu", "Peringatan kalau data sudah dibaca", "Maksimal 3 aksi tulis per permintaan", "Hapus lunak, bisa dipulihkan", "Semua keputusan tercatat di log"].forEach((s, i) => {
    const y = 180 + i * 56;
    b += box(660, y, 500, 46, { r: 10, sw: 3 }) + text(680, y + 31, s, S());
  });
  b += note(740, "Instruksi di prompt membantu, tetapi pagar yang bisa diandalkan ada di kode.");
  return frame("Alur serangan prompt injection lewat catatan dan lapisan pertahanan di kode: persetujuan manusia membuat data tetap utuh", 780, b, AH);
}

const out = new URL("../../public/studio/asisten-agent-mcp/", import.meta.url);
mkdirSync(out, { recursive: true });
for (const [nama, f] of Object.entries({ arsitektur, "serangan-injeksi": injeksi })) writeFileSync(new URL(`${nama}.svg`, out), f());
