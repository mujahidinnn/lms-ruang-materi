// Diagrams for Studio Proyek "toko-keranjang-ngrx", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/toko-keranjang-ngrx.mjs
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

function aliran() {
  let b = title("Aliran satu arah NgRx");
  b += node(40, 120, 270, 120, "Komponen", ["klik tombol"]);
  b += node(465, 120, 270, 120, "Aksi", ["[Keranjang] Ditambah"], M1);
  b += node(890, 120, 270, 120, "Reducer", ["state lama ke baru"]);
  b += node(890, 400, 270, 120, "Store", ["katalog, keranjang"], M3);
  b += node(465, 400, 270, 120, "Selector", ["baris, ringkasan"]);
  b += node(465, 610, 270, 120, "Effect", ["HTTP, simpan, bayar"], M1);
  b += arrow("M314 180 L455 180") + mid(385, 162, "dispatch", { size: 19 });
  b += arrow("M739 180 L880 180");
  b += arrow("M1025 244 L1025 390");
  b += arrow("M886 460 L745 460");
  b += arrow("M461 460 L175 460 L175 248") + mid(318, 442, "signal", { size: 19 });
  b += arrow("M560 244 L560 310 L380 310 L380 670 L455 670", true) + text(394, 570, "mendengarkan", { size: 19 });
  b += arrow("M739 670 L820 670 L820 215 L743 215", true) + text(836, 605, "aksi hasil", { size: 19 });
  return frame("Komponen mengirim aksi, reducer mengubah store, selector memberi data, effect mengurus dunia luar", 760, b);
}

function state() {
  let b = title("Yang disimpan dan yang dihitung");
  b += text(40, 130, "Disimpan di store", { size: 26, weight: 800 });
  b += node(40, 150, 540, 140, "katalog", ["produk: nama, harga, stok", "status: memuat, siap, gagal"]);
  b += node(620, 150, 540, 140, "keranjang", ["item: { 1: 2, 4: 3 }", "mengirim, pesan"], M1);
  b += arrow("M310 294 L520 372") + arrow("M890 294 L680 372");
  b += node(360, 380, 480, 110, "selectBaris", ["nama, harga, jumlah, subtotal"]);
  b += arrow("M600 494 L600 532");
  b += node(360, 540, 480, 140, "selectRingkasan", ["jumlah barang, subtotal,", "diskon 10%, total"], M3);
  b += mid(600, 725, "Harga berubah di katalog, total ikut berubah. Tidak ada salinan yang basi.", { size: 22 });
  return frame("State katalog dan keranjang digabung selector menjadi baris dan ringkasan", 755, b);
}

const out = new URL("../../public/studio/toko-keranjang-ngrx/", import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL("aliran-ngrx.svg", out), aliran());
writeFileSync(new URL("state-selector.svg", out), state());
