// Diagrams for Studio Proyek "booking-lapangan-nextjs", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/booking-lapangan-nextjs.mjs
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
const line = (x1, y1, x2, y2, { sw = 4, stroke = INK, dash } = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;

function alurPemesanan() {
  let b = text(600, 62, "Satu pemesanan, dari form sampai database", { size: 40, weight: 800, anchor: "middle" });
  b += node(170, 110, 290, 130, "Browser", ["form pesan", "(FormPesan.tsx)"]);
  b += node(600, 110, 300, 130, "Server action", ["pesanLapangan", "app/actions.ts"], M1);
  b += node(1030, 110, 290, 130, "Zod + aturan jam", ["skemaPesan", "alasanTidakBisa"], "#ffffff");
  b += arrow(315, 175, 448, 175) + text(382, 160, "POST", S({ anchor: "middle", weight: 700, mono: true }));
  b += arrow(752, 175, 883, 175) + text(818, 160, "periksa", S({ anchor: "middle", weight: 700 }));
  // gagal validasi balik
  b += arrow(1030, 245, 1030, 330, { dash: "10 8" }) + text(1046, 292, "tidak valid", S());
  b += node(1030, 335, 290, 90, "Pesan error", ["isian tetap ada"], "#ffffff");
  b += arrow(885, 380, 318, 380, { dash: "10 8" }) + text(600, 352, "dikembalikan ke form lewat useActionState", S({ anchor: "middle" }));
  // lolos validasi
  b += arrow(600, 245, 600, 470) + text(616, 440, "lolos", S({ weight: 700 }));
  b += box(300, 475, 600, 190, { fill: M3, r: 20 });
  b += text(600, 520, "PostgreSQL: INSERT INTO bookings", { size: 28, weight: 800, anchor: "middle" });
  b += text(600, 558, "exclusion constraint memeriksa", S({ anchor: "middle" }));
  b += text(600, 590, "lapangan sama, tanggal sama, jam bertumpuk?", S({ anchor: "middle", mono: true, size: 20 }));
  b += text(600, 636, "satu pemenang, tanpa celah balapan", { size: 24, weight: 800, anchor: "middle" });
  b += node(190, 700, 330, 110, "Berhasil", ["redirect ke /booking/[uuid]"], M1);
  b += node(1010, 700, 330, 110, "Ditolak (23P01 / 40P01)", ["pesan: jam sudah dipesan"], "#ffffff");
  b += arrow(420, 668, 300, 696) + arrow(780, 668, 900, 696);
  b += note(860, "Server action bisa dipanggil siapa saja, jadi validasi dan penjaga bentrok ada di server.");
  return frame("Alur pemesanan: form memanggil server action, Zod dan aturan jam memeriksa input, lalu constraint database memutuskan; hasilnya redirect ke bukti atau pesan bentrok", 900, b, AH);
}

function rentangJam() {
  const x0 = 270, w = 52, jam = (j) => x0 + (j - 8) * w; // 08.00 sampai 23.00
  let b = text(600, 62, "Rentang jam: batas awal masuk, batas akhir tidak", { size: 40, weight: 800, anchor: "middle" });
  for (let j = 8; j <= 23; j++) {
    b += line(jam(j), 118, jam(j), 665, { sw: 2, stroke: "#d8dbd0" });
    b += text(jam(j), 104, String(j), S({ anchor: "middle", size: 20 }));
  }
  const bar = (y, a, z, label, fill, tag, ok) => {
    let s = box(jam(a) + 3, y, (z - a) * w - 6, 56, { fill, r: 12, sw: 4 });
    s += text(60, y + 36, label, { size: 24, weight: 700, mono: true });
    if (tag) s += text(jam(23) + 40, y + 36, tag, { size: 22, weight: 800, fill: ok ? "#2f6b12" : "#a11" });
    return s;
  };
  b += text(40, 130, "Sudah ada", S({ weight: 800 }));
  b += bar(145, 19, 21, "19.00-21.00", M3);
  b += line(40, 215, 1160, 215, { sw: 2, stroke: INK, dash: "8 8" });
  b += text(40, 240, "Percobaan", S({ weight: 800 }));
  const rows = [
    [240, 17, 19, "17.00-19.00", "boleh", true],
    [310, 21, 22, "21.00-22.00", "boleh", true],
    [380, 18, 20, "18.00-20.00", "ditolak", false],
    [450, 20, 22, "20.00-22.00", "ditolak", false],
    [520, 19, 21, "19.00-21.00", "ditolak", false],
    [590, 18, 22, "18.00-22.00", "ditolak", false],
  ];
  rows.forEach(([y, a, z, l, t, ok]) => (b += bar(y, a, z, l, ok ? M1 : "#f6d3d3", t, ok)));
  b += box(40, 750, 1120, 130, { r: 16, sw: 3 });
  b += text(70, 794, "int4range(19, 21) berarti jam 19 dan 20 terpakai, jam 21 belum.", S({ weight: 700 }));
  b += text(70, 832, "Dua rentang bentrok bila bertumpuk (&&). Yang cuma bersambung tidak bertumpuk.", S());
  b += text(70, 866, "Contoh: [17,19) dan [19,21) bersambung di jam 19, jadi aman.", S());
  return frame("Garis waktu 08 sampai 23: booking 19.00-21.00 sudah ada. 17-19 dan 21-22 boleh karena hanya bersambung, sedangkan 18-20, 20-22, 19-21, dan 18-22 ditolak karena bertumpuk", 910, b);
}

function lapisAdmin() {
  let b = text(600, 62, "Tiga penjaga untuk halaman admin", { size: 40, weight: 800, anchor: "middle" });
  b += node(95, 330, 150, 100, "Request", ["ke /admin"], "#ffffff");
  const gate = (x, n, title, lines, fill) => node(x, 150, 300, 300, `${n}. ${title}`, lines, fill);
  b += gate(345, 1, "proxy.ts", ["penyaring awal", "cookie sah?", "tidak: 307 ke", "/admin/login", "", "cepat, tapi tidak", "cukup sendirian"], M1);
  b += gate(695, 2, "Halaman", ["wajibAdmin()", "dipanggil sebelum", "membaca data", "", "tidak sah: redirect"], M1);
  b += gate(1045, 3, "Server action", ["batalkan()", "wajibAdmin() di", "baris pertama", "", "bisa dipanggil lewat", "POST dari mana pun"], M3);
  b += arrow(172, 380, 188, 380) + arrow(500, 380, 538, 380) + arrow(850, 380, 888, 380);
  b += box(40, 500, 1120, 250, { r: 16, sw: 3 });
  b += text(70, 546, "Yang membuat sesi bisa dipercaya", S({ weight: 800 }));
  ["cookie = waktu-berakhir.tandatangan (HMAC-SHA256), diubah sedikit saja langsung tidak sah", "kunci tanda tangan memuat kata sandi admin: ganti sandi, semua sesi lama mati", "httpOnly + secure di produksi + SameSite Lax", "login salah lebih dari 5 kali per 15 menit per alamat: diblokir (dicatat di database)", "tanpa SESSION_SECRET dan ADMIN_PASSWORD yang panjang, aplikasi menolak berjalan"].forEach((l, i) => (b += text(70, 590 + i * 32, "- " + l, S({ size: 21 }))));
  b += note(810, "Proxy bisa dilewati oleh jalur lain. Karena itu penjaga sebenarnya ada di halaman dan di setiap action.");
  return frame("Tiga penjaga admin: proxy.ts sebagai penyaring awal, wajibAdmin di halaman, dan wajibAdmin di setiap server action, ditambah sesi bertanda tangan dan batas percobaan login", 850, b, AH);
}

const DIAGRAMS = { "alur-pemesanan": alurPemesanan, "rentang-jam": rentangJam, "lapis-admin": lapisAdmin };
mkdirSync("public/studio/booking-lapangan-nextjs", { recursive: true });
for (const [name, draw] of Object.entries(DIAGRAMS)) {
  writeFileSync(`public/studio/booking-lapangan-nextjs/${name}.svg`, draw());
  console.log(name);
}
