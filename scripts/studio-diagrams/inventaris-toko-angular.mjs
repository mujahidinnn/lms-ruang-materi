// Diagrams for Studio Proyek "inventaris-toko-angular", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/inventaris-toko-angular.mjs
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

function rancangan() {
  let b = title("Rancangan layar dan alamatnya");
  // daftar
  b += box(40, 110, 540, 520, { r: 18 }) + box(40, 110, 540, 56, { fill: INK, r: 18 }) + text(64, 147, "/?q=&kategori=&menipis=1", { fill: "#ffffff", mono: true, size: 21 });
  ["Jenis produk", "Stok menipis", "Nilai stok"].forEach((s, i) => { b += box(64 + i * 168, 190, 156, 76, { fill: M1, sw: 3 }) + mid(142 + i * 168, 236, s, { size: 18, weight: 700 }); });
  b += box(64, 286, 240, 50, { sw: 3 }) + text(80, 318, "Cari nama atau SKU", { size: 18 });
  b += box(316, 286, 116, 50, { sw: 3 }) + mid(374, 318, "Kategori", { size: 18 });
  b += box(444, 286, 112, 50, { sw: 3 }) + mid(500, 318, "Menipis", { size: 18 });
  [0, 1, 2].forEach((i) => {
    const y = 358 + i * 86;
    b += box(64, y, 492, 72, { fill: i === 1 ? M3 : "#ffffff", sw: 3 });
    b += text(82, y + 31, i === 1 ? "Produk menipis" : "Nama produk", { size: 20, weight: 700 }) + text(82, y + 57, "SKU, kategori, harga", { size: 17 });
    b += mid(420, y + 45, "−  14  +", { size: 24, weight: 800 }) + mid(515, y + 44, "Ubah", { size: 18, weight: 700 });
  });
  // form
  b += box(660, 110, 500, 520, { r: 18 }) + box(660, 110, 500, 56, { fill: INK, r: 18 }) + text(684, 147, "/produk/baru  dan  /produk/:id", { fill: "#ffffff", mono: true, size: 21 });
  ["Nama (wajib, maks. 60)", "SKU (ABC-123, unik)", "Kategori", "Stok (bulat, min. 0)", "Batas menipis", "Harga jual"].forEach((s, i) => {
    b += box(690, 188 + i * 63, 440, 48, { sw: 3 }) + text(710, 219 + i * 63, s, { size: 19 });
  });
  b += box(690, 568, 130, 46, { fill: M3, sw: 3 }) + mid(755, 598, "Simpan", { size: 19, weight: 800 });
  b += arrow("M582 395 L652 395") + arrow("M658 470 L588 470");
  b += mid(600, 678, "Alamat lain (**) menampilkan halaman tidak ditemukan.", { size: 22 });
  return frame("Wireframe halaman daftar dan form produk beserta alamat rutenya", 710, b);
}

function aliranData() {
  let b = title("Satu pintu untuk semua perubahan data");
  b += node(40, 120, 300, 130, "produk-awal.json", ["data contoh di public/", "dibaca lewat HttpClient"]);
  b += node(40, 400, 300, 130, "localStorage", ["data milik pengunjung", "bertahan setelah reload"]);
  b += box(450, 120, 320, 410, { fill: M1, r: 18 }) + mid(610, 168, "Service Inventaris", { size: 27, weight: 800 });
  b += box(480, 195, 260, 82, { sw: 3 }) + mid(610, 230, "signal _produk", { weight: 800, mono: true, size: 20 }) + mid(610, 259, "hanya service yang menulis", { size: 18 });
  ["tambah()", "ubah()", "geserStok()", "hapus()"].forEach((s, i) => { b += box(480, 296 + i * 55, 260, 44, { sw: 3 }) + mid(610, 325 + i * 55, s, { mono: true, size: 20 }); });
  b += node(880, 120, 280, 130, "DaftarProduk", ["computed: hasil,", "total, jumlah menipis"]);
  b += node(880, 400, 280, 130, "FormProduk", ["Signal Forms", "dan validasinya"]);
  b += arrow("M342 185 L440 215") + mid(390, 160, "sekali", { size: 19 });
  b += arrow("M448 440 L350 440") + arrow("M342 495 L440 495") + mid(395, 425, "simpan", { size: 19 }) + mid(395, 530, "baca", { size: 19 });
  b += arrow("M772 175 L870 175") + mid(822, 158, "baca", { size: 19 });
  b += arrow("M880 250 C 840 300, 820 350, 774 380") + arrow("M878 465 L778 465");
  b += mid(912, 335, "tombol − +, hapus", { size: 19, anchor: "start" }) + mid(825, 495, "simpan", { size: 19 });
  b += mid(600, 590, "Komponen membaca signal dan memanggil method. Angular memperbarui tampilan sendiri.", { size: 22 });
  return frame("Aliran data antara berkas contoh, localStorage, service Inventaris, dan dua halaman", 620, b);
}

const out = new URL("../../public/studio/inventaris-toko-angular/", import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL("rancangan-layar.svg", out), rancangan());
writeFileSync(new URL("aliran-data.svg", out), aliranData());
