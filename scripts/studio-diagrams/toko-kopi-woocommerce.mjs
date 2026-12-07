// Diagrams for Studio Proyek "toko-kopi-woocommerce", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/toko-kopi-woocommerce.mjs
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
const line = (x1, y1, x2, y2, { sw = 4, dash } = {}) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const AH = '<marker id="ah" markerWidth="14" markerHeight="14" refX="11" refY="7" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L14 7L0 14z" fill="#0f100d"/></marker>';
const arrow = (x1, y1, x2, y2, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="5" stroke-linecap="round"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""} marker-end="url(#ah)"/>`;
const S = (o = {}) => ({ size: 22, weight: 500, ...o });
const note = (y, s, w = 500) => text(600, y, s, { size: 24, anchor: "middle", weight: w });
// A box with a bold title and smaller lines under it, centered on x.
const node = (x, y, w, h, title, lines = [], fill = "#ffffff", mono = false) =>
  box(x - w / 2, y, w, h, { fill, r: 16 }) + text(x, y + 40, title, { size: 26, weight: 800, anchor: "middle" }) +
  lines.map((l, i) => text(x, y + 76 + i * 30, l, S({ anchor: "middle", mono }))).join("");

const OUT = "public/studio/toko-kopi-woocommerce";
const judul = (s) => text(600, 62, s, { size: 40, weight: 800, anchor: "middle" });

function stack() {
  let b = judul("Toko lokalmu: tiga layanan Docker Compose");
  b += node(170, 150, 260, 150, "Browser", ["localhost:8080"]);
  b += arrow(304, 225, 436, 225);
  b += node(600, 150, 320, 150, "wordpress", ["Apache + PHP 8.3", "WordPress + WooCommerce"], M1);
  b += arrow(764, 225, 886, 225);
  b += node(1030, 150, 280, 150, "db", ["MariaDB 11.8", "produk, pesanan"], M1);
  b += node(600, 390, 320, 120, "wpcli", ["dipanggil lewat ./wp"]);
  b += arrow(600, 388, 600, 304);
  b += arrow(764, 450, 1000, 306);
  b += node(170, 390, 260, 120, "Foldermu", ["plugin/ dan skrip/"], M3);
  b += arrow(304, 390, 436, 290, { dash: "10 10" });
  b += note(575, "Volume wp-data dan db-data menyimpan isi toko. docker compose down tidak menghapusnya,");
  b += note(608, "docker compose down -v menghapusnya.", 700);
  return frame("Browser mengakses layanan wordpress di localhost 8080, yang menyimpan data di layanan db; wpcli dipakai untuk perintah, folder plugin dan skrip dipasang dari komputer", 640, b, AH);
}

function zona() {
  let b = judul("Zona ongkir dicek dari atas ke bawah");
  b += text(600, 104, "Zona pertama yang cocok dengan alamat pembeli yang dipakai", S({ anchor: "middle", size: 24 }));
  const rows = [
    ["1. Kota Bandung", "kode pos 40111 sampai 40625", "Kurir toko Rp 10.000", "Ambil di sangrai Rp 0", M3],
    ["2. Pulau Jawa", "provinsi BT, JK, JB, JT, YO, JI", "Reguler Jawa Rp 18.000", "Gratis mulai Rp 300.000", M1],
    ["3. Luar Jawa", "negara Indonesia (sisanya)", "Reguler Rp 35.000", "", "#ffffff"],
  ];
  rows.forEach(([n, l, m1, m2, f], i) => {
    const y = 140 + i * 180;
    b += box(60, y, 480, 130, { fill: f, r: 16 }) + text(90, y + 55, n, { size: 32, weight: 800 }) + text(90, y + 98, l, S({ size: 24 }));
    b += arrow(544, y + 65, 636, y + 65);
    b += box(640, y, 500, 130, { r: 16 }) + text(670, y + (m2 ? 55 : 75), m1, { size: 26, weight: 700 }) + (m2 ? text(670, y + 98, m2, { size: 26, weight: 700 }) : "");
    if (i < 2) b += arrow(300, y + 134, 300, y + 176, { dash: "8 8" }) + text(320, y + 162, "tidak cocok", S({ size: 20 }));
  });
  b += note(705, "Alamat di luar Indonesia tidak bisa dipilih karena toko hanya menjual ke Indonesia.");
  return frame("Tiga zona ongkir berurutan: Kota Bandung berdasarkan kode pos, Pulau Jawa berdasarkan provinsi, lalu Luar Jawa", 740, b, AH);
}

function pesanan() {
  let b = judul("Status pesanan untuk pembayaran offline");
  b += node(600, 110, 560, 90, "Pembeli menekan Lakukan Pemesanan");
  b += arrow(480, 204, 300, 276) + arrow(720, 204, 900, 276);
  b += node(280, 280, 400, 130, "Transfer bank", ["status: On hold", "stok langsung berkurang"], M1);
  b += node(920, 280, 400, 130, "COD", ["status: Processing", "stok langsung berkurang"], M1);
  b += arrow(280, 414, 280, 506) + text(300, 468, "kamu cek mutasi rekening", S({ size: 22 }));
  b += node(280, 510, 400, 100, "Processing", ["dana masuk, kemas kopinya"], M1);
  b += arrow(920, 414, 920, 646) + text(900, 530, "antar dan terima uang", S({ anchor: "end" }));
  b += arrow(280, 614, 420, 668);
  b += arrow(920, 646, 780, 680);
  b += node(600, 640, 340, 100, "Completed", ["pesanan selesai"], M3);
  b += note(800, "Tidak dibayar? Ubah ke Cancelled dan stok dikembalikan.", 700);
  return frame("Pesanan transfer bank masuk On hold lalu Processing setelah dana dicek; pesanan COD langsung Processing; keduanya berakhir Completed", 830, b, AH);
}

mkdirSync(OUT, { recursive: true });
for (const [n, f] of [["stack-lokal", stack], ["zona-ongkir", zona], ["alur-pesanan", pesanan]]) writeFileSync(`${OUT}/${n}.svg`, f());
