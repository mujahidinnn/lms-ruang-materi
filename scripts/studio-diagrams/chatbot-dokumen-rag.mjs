// Diagrams for Studio Proyek "chatbot-dokumen-rag", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/chatbot-dokumen-rag.mjs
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

function alur() {
  let b = judul("Dua alur RAG: menyiapkan indeks dan menjawab");
  const lajur = (y, nama, kapan, isi, fill) => {
    b += text(40, y, nama, { size: 28, weight: 800 }) + text(1160, y, kapan, S({ anchor: "end" }));
    isi.forEach(([t, l], i) => {
      const x = 150 + i * 300;
      b += node(x, y + 26, 240, 130, t, l, fill);
      if (i < isi.length - 1) b += arrow(x + 126, y + 91, x + 172, y + 91);
    });
  };
  lajur(130, "1. Menyiapkan indeks", "sekali, setiap dokumen berubah", [
    ["Dokumen", [".md .txt .pdf", "folder dokumen/"]],
    ["Potong", ["per heading,", "maks 900 karakter"]],
    ["Embedding", ["satu vektor", "per potongan"]],
    ["Indeks", ["data/index.json", "teks + vektor"]],
  ], M1);
  lajur(380, "2. Menjawab", "setiap pertanyaan", [
    ["Pertanyaan", ["dari halaman web", "POST /api/tanya"]],
    ["Cari", ["embedding tanya,", "ambil 4 terdekat"]],
    ["Model", ["jawab hanya dari", "tag <sumber>"]],
    ["Periksa", ["kutipan harus ada", "di sumbernya"]],
  ], "#ffffff");
  b += arrow(1050, 292, 480, 400, { dash: "10 8" }) + text(600, 346, "dibaca saat mencari", S({ anchor: "middle" }));
  b += note(600, "Model bahasa tidak pernah membaca seluruh dokumen, hanya potongan yang terpilih.");
  return frame("Alur menyiapkan indeks: dokumen, potong, embedding, indeks. Alur menjawab: pertanyaan, cari potongan terdekat, model, periksa kutipan", 640, b, AH);
}

function penjaga() {
  let b = judul("Empat penjaga sebelum jawaban sampai ke pengguna");
  const daftar = [
    ["Skor tertinggi cukup?", "model bahasa tidak dipanggil", "skor_rendah"],
    ["Balasan sesuai skema JSON?", "bentuknya salah atau terpotong", "format_salah"],
    ["Model bilang ditemukan?", "sumber tidak memuat jawaban", "model_menolak"],
    ["Kutipan ada di sumber?", "nomor atau teksnya karangan", "sitasi_tidak_sah"],
  ];
  daftar.forEach(([t, d, alasan], i) => {
    const y = 110 + i * 130;
    b += box(60, y, 460, 86, { fill: M1, r: 16 }) + text(290, y + 53, t, { size: 26, weight: 800, anchor: "middle" });
    b += arrow(526, y + 43, 650, y + 43) + text(588, y + 30, "tidak", S({ anchor: "middle" }));
    b += box(660, y, 480, 86, { r: 16, sw: 3 }) + text(900, y + 36, alasan, { size: 23, weight: 800, anchor: "middle", mono: true }) + text(900, y + 68, d, S({ anchor: "middle" }));
    b += arrow(290, y + 90, 290, y + 124) + text(310, y + 115, "ya", S());
  });
  b += box(60, 636, 460, 86, { fill: M3, r: 16 }) + text(290, 689, "Jawaban + sitasi", { size: 28, weight: 800, anchor: "middle" });
  b += text(900, 676, "Keempat jalur kanan menjawab sama:", S({ anchor: "middle" })) + text(900, 710, '"tidak aku temukan di dokumen"', S({ anchor: "middle", weight: 700 }));
  return frame("Empat pemeriksaan berurutan: skor kemiripan, skema balasan, keputusan model, dan keaslian kutipan. Gagal di salah satunya berarti menolak menjawab", 750, b, AH);
}

const out = new URL("../../public/studio/chatbot-dokumen-rag/", import.meta.url);
mkdirSync(out, { recursive: true });
for (const [nama, f] of Object.entries({ "alur-rag": alur, "empat-penjaga": penjaga })) writeFileSync(new URL(`${nama}.svg`, out), f());
