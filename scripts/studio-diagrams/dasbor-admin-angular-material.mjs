// Diagrams for Studio Proyek "dasbor-admin-angular-material", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/dasbor-admin-angular-material.mjs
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

function komponen() {
  let b = title("Siapa memegang data");
  b += node(390, 110, 420, 150, "PesananStore", ["signal daftar pesanan", "disimpan di localStorage"], M3);
  b += node(40, 360, 340, 150, "Ringkasan", ["4 kartu angka", "hanya membaca"], M1);
  b += node(430, 360, 340, 150, "TabelPesanan", ["saring, urut, halaman", "memanggil store"], M1);
  b += node(820, 360, 340, 150, "DialogPesanan", ["Reactive Forms", "tidak menyentuh store"], M1);
  b += arrow("M430 262 L230 352") + mid(280, 290, "baca", { size: 20 });
  b += arrow("M560 262 L560 352") + mid(515, 316, "baca", { size: 20 });
  b += arrow("M640 352 L640 268") + mid(775, 316, "tambah / ubah / hapus", { size: 20 });
  b += arrow("M772 405 L812 405") + arrow("M818 470 L778 470");
  b += mid(600, 560, "Tabel membuka dialog dengan data lama, dialog menutup dengan data baru.", { size: 22 });
  return frame("Alur data antara store, ringkasan, tabel, dan dialog", 600, b);
}

function alurTabel() {
  let b = title("Perjalanan data di MatTableDataSource");
  const tahap = [["data", ["48 pesanan", "dari store"]], ["filter", ["kata cari", "dan status"]], ["sort", ["MatSort:", "klik judul kolom"]], ["paginator", ["potong", "10 per halaman"]], ["baris", ["yang tampil", "di layar"]]];
  tahap.forEach(([h, l], i) => {
    b += node(30 + i * 236, 120, 196, 150, h, l, i === 4 ? M3 : M1);
    if (i < 4) b += arrow(`M${230 + i * 236} 195 L${260 + i * 236} 195`);
  });
  b += mid(600, 340, "Urutannya tetap: saring dulu, baru urutkan, baru dipotong per halaman.", { size: 22 });
  b += mid(600, 376, "Karena itu angka di paginator mengikuti hasil saringan.", { size: 22 });
  return frame("Data tabel melewati filter, sort, lalu paginator sebelum tampil", 410, b);
}

const out = new URL("../../public/studio/dasbor-admin-angular-material/", import.meta.url);
mkdirSync(out, { recursive: true });
for (const [n, s] of [["alur-data", komponen()], ["alur-tabel", alurTabel()]]) writeFileSync(new URL(`${n}.svg`, out), s);
