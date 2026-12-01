// Diagrams for Studio Proyek "hotspot-wifi-kafe", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/hotspot-wifi-kafe.mjs
import { mkdirSync, writeFileSync } from "node:fs";

const INK = "#0f100d", M1 = "#e3edc8", M3 = "#b5d36f", PINK = "#f4b6c2";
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
const box = (x, y, w, h, { fill = "#ffffff", r = 14, sw = 4, dash } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const line = (x1, y1, x2, y2, { sw = 4, dash } = {}) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const AH = '<marker id="ah" markerWidth="14" markerHeight="14" refX="11" refY="7" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L14 7L0 14z" fill="#0f100d"/></marker>';
const arrow = (x1, y1, x2, y2, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="${o.sw ?? 5}" stroke-linecap="round"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""} marker-end="url(#ah)"/>`;
const circle = (cx, cy, r, { fill = "#ffffff", sw = 4, dash, op = 1 } = {}) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" fill-opacity="${op}" stroke="${INK}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const S = (o = {}) => ({ size: 22, weight: 500, ...o });
const M = (o = {}) => ({ size: 18, weight: 600, mono: true, ...o });
const note = (y, s, w = 500) => text(600, y, s, { size: 24, anchor: "middle", weight: w });
const node = (x, y, w, h, title, lines = [], fill = "#ffffff", mono = false) =>
  box(x - w / 2, y, w, h, { fill, r: 16 }) + text(x, y + 38, title, { size: 25, weight: 800, anchor: "middle" }) +
  lines.map((l, i) => text(x, y + 72 + i * 28, l, S({ size: 20, anchor: "middle", mono }))).join("");
const cross = (x, y) => line(x - 14, y - 14, x + 14, y + 14, { sw: 6 }) + line(x - 14, y + 14, x + 14, y - 14, { sw: 6 });

// Denah 16 x 10 m dalam ruang + teras 16 x 4 m, skala 60 px per meter.
function denah() {
  const X = (m) => 120 + m * 60, Y = (m) => 110 + m * 60;
  let b = text(600, 56, "Denah Kopi Senja: letak AP dan rencana kanal", { size: 32, weight: 800, anchor: "middle" });
  // jangkauan perkiraan -67 dBm (dari survei), dipotong di batas bangunan
  b += `<g clip-path="url(#gedung)">` + circle(X(6), Y(3), 480, { fill: M1, sw: 3, dash: "10 8", op: 0.7 }) +
    circle(X(8), Y(11.2), 420, { fill: M3, sw: 3, dash: "10 8", op: 0.35 }) + `</g>`;
  // dinding luar ruang dalam dan teras
  b += `<rect x="${X(0)}" y="${Y(0)}" width="${16 * 60}" height="${10 * 60}" fill="none" stroke="${INK}" stroke-width="8"/>`;
  b += `<rect x="${X(0)}" y="${Y(10)}" width="${16 * 60}" height="${4 * 60}" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="14 10"/>`;
  // dapur (dinding bata) dan bar
  b += box(X(11), Y(0), 5 * 60, 4 * 60, { fill: "#f3f3ef", r: 0, sw: 6 }) + text(X(13.5), Y(2), "Dapur", S({ anchor: "middle", weight: 700 })) + text(X(13.5), Y(2) + 28, "dinding bata", S({ size: 18, anchor: "middle" }));
  b += box(X(1), Y(1), 6 * 60, 70, { fill: "#ffffff", r: 8, sw: 3 }) + text(X(4), Y(1) + 44, "Bar + kasir", S({ anchor: "middle", weight: 700 }));
  // meja
  for (const [mx, my] of [[2, 5], [5, 5], [8, 5], [2, 8], [5, 8], [8, 8], [12, 6], [14, 8.2], [3, 12], [5.6, 12.9], [11, 12.8], [14, 12]]) b += circle(X(mx), Y(my), 22, { sw: 3 });
  b += text(X(1.2), Y(13.6), "Teras (semi terbuka)", S({ size: 20, weight: 700 }));
  b += line(X(11), Y(10), X(13), Y(10), { sw: 10 }) + text(X(12), Y(10) + 30, "pintu kaca", S({ size: 18, anchor: "middle" }));
  // AP
  const ap = (x, y, nama, k) => box(x - 78, y - 34, 156, 68, { fill: INK, r: 12, sw: 3 }) +
    text(x, y - 6, nama, { size: 20, weight: 800, anchor: "middle", fill: "#ffffff" }) + text(x, y + 22, k, { size: 17, weight: 600, anchor: "middle", fill: M3, mono: true });
  b += line(X(6), Y(3) + 34, X(6), Y(9.6), { sw: 3, dash: "4 6" }) + line(X(6), Y(9.6), X(8), Y(9.6), { sw: 3, dash: "4 6" }) + line(X(8), Y(9.6), X(8), Y(11.2) - 34, { sw: 3, dash: "4 6" });
  b += ap(X(6), Y(3), "AP-1 RTR-KAFE", "ch 1 + ch 36");
  b += ap(X(8), Y(11.2), "AP-2 AP-TERAS", "ch 11 + ch 149");
  b += text(X(6) + 12, Y(7.4), "kabel UTP trunk VLAN 20 + 30", M({ size: 16 }));
  // legenda
  const ly = 1010;
  b += box(60, ly, 1080, 150, { fill: "#ffffff", r: 16, sw: 3 });
  b += circle(110, ly + 45, 20, { fill: M1, sw: 3, dash: "6 5" }) + text(145, ly + 53, "area sinyal >= -67 dBm AP-1 (hasil survei)", S({ size: 20 }));
  b += circle(110, ly + 105, 20, { fill: M3, sw: 3, dash: "6 5", op: 0.6 }) + text(145, ly + 113, "area sinyal >= -67 dBm AP-2", S({ size: 20 }));
  b += text(690, ly + 45, "2,4 GHz: ch 1 dan 11, lebar 20 MHz", M({ size: 19 }));
  b += text(690, ly + 80, "5 GHz : ch 36 dan 149, lebar 40 MHz", M({ size: 19 }));
  b += text(690, ly + 115, "skala: 1 m = 60 px, ruang 16 x 10 m + teras 4 m", S({ size: 18 }));
  return frame("Denah kafe 16 x 10 meter dengan teras 4 meter: AP-1 di depan bar memakai kanal 1 dan 36, AP-2 di teras memakai kanal 11 dan 149, lingkaran putus-putus menunjukkan area sinyal minimal -67 dBm, dapur berdinding bata di pojok kanan atas", 1180, b, `<clipPath id="gedung"><rect x="${X(0)}" y="${Y(0)}" width="${16 * 60}" height="${14 * 60}"/></clipPath>`);
}

function jaringan() {
  let b = text(600, 56, "Dua jaringan di satu router: TAMU (hotspot) dan POS", { size: 32, weight: 800, anchor: "middle" });
  b += node(600, 90, 260, 100, "Internet", ["modem ISP 100/50 Mbps"]);
  b += arrow(600, 190, 600, 238);
  b += text(616, 222, "ether1 (WAN)", M({ size: 17 }));
  b += box(330, 240, 540, 190, { fill: M3, r: 18 });
  b += text(600, 280, "RTR-KAFE (hAP ax2)", { size: 27, weight: 800, anchor: "middle" });
  b += text(600, 316, "bridge br-lan, vlan-filtering=yes", M({ size: 18, anchor: "middle" }));
  b += text(600, 348, "hotspot hs-tamu di vlan20-tamu", M({ size: 18, anchor: "middle" }));
  b += text(600, 380, "queue tamu-total 40M/80M", M({ size: 18, anchor: "middle" }));
  b += text(600, 412, "firewall: TAMU hanya ke WAN", M({ size: 18, anchor: "middle" }));
  // ports
  b += line(400, 430, 220, 520, { sw: 5 }) + text(250, 470, "ether2 trunk 20+30", M({ size: 16, anchor: "end" }));
  b += line(600, 430, 600, 520, { sw: 5 }) + text(612, 490, "wifi AP-1", M({ size: 16 }));
  b += line(800, 430, 980, 520, { sw: 5 }) + text(905, 470, "ether3 VLAN 30", M({ size: 16 }));
  b += node(220, 520, 300, 110, "AP-TERAS (cAP ax)", ["ch 11 + ch 149"], M1);
  b += node(600, 520, 300, 110, "Radio AP-1", ["ch 1 + ch 36"], M1);
  b += node(980, 520, 300, 110, "PC kasir", ["printer struk"], "#ffffff");
  // SSID columns
  const ssid = (x, y, nama, l, fill) => box(x - 230, y, 460, 170, { fill, r: 16 }) + text(x, y + 40, nama, { size: 24, weight: 800, anchor: "middle" }) + l.map((s, i) => text(x, y + 76 + i * 30, s, S({ size: 20, anchor: "middle" }))).join("");
  b += line(220, 630, 300, 700, { sw: 3, dash: "6 6" }) + line(600, 630, 300, 700, { sw: 3, dash: "6 6" });
  b += line(220, 630, 860, 700, { sw: 3, dash: "6 6" }) + line(600, 630, 860, 700, { sw: 3, dash: "6 6" }) + line(980, 630, 980, 700, { sw: 3, dash: "6 6" });
  b += ssid(300, 700, "KopiSenja-Gratis", ["VLAN 20, 10.20.20.0/24", "terbuka + login voucher", "client-isolation, horizon 1"], "#ffffff");
  b += ssid(860, 700, "KopiSenja-Kasir + kabel", ["VLAN 30, 10.20.30.0/24", "WPA2/WPA3, tablet POS", "kelola router dari sini"], "#ffffff");
  // blocked
  b += line(530, 785, 630, 785, { sw: 5, dash: "10 8" }) + cross(580, 785);
  b += text(580, 830, "ditolak", S({ size: 20, anchor: "middle", weight: 800 }));
  b += box(160, 900, 880, 66, { fill: PINK, r: 14, sw: 3 }) + text(600, 942, "Tamu ke tamu? Ditolak di AP (isolasi) dan di bridge (horizon).", S({ size: 22, anchor: "middle", weight: 700 }));
  return frame("Topologi kafe: internet ke RTR-KAFE, yang menjalankan hotspot di VLAN 20 dan batas total tamu; ether2 trunk ke AP-TERAS, radio AP-1 di router, ether3 ke PC kasir. SSID KopiSenja-Gratis masuk VLAN 20 dengan login voucher, SSID KopiSenja-Kasir dan kabel kasir masuk VLAN 30; tamu tidak bisa ke POS maupun ke sesama tamu", 1000, b, AH);
}

function alur() {
  let b = text(600, 56, "Perjalanan HP tamu dari sambung Wi-Fi sampai waktu habis", { size: 30, weight: 800, anchor: "middle" });
  const kol = [[210, "HP tamu"], [600, "RTR-KAFE (hotspot)"], [990, "Internet"]];
  for (const [x, t] of kol) b += box(x - 150, 90, 300, 60, { fill: x === 600 ? M3 : M1, r: 14 }) + text(x, 130, t, { size: 24, weight: 800, anchor: "middle" }) + line(x, 150, x, 815, { sw: 3, dash: "6 8" });
  const lang = [
    [200, 210, 600, "1. sambung SSID, minta DHCP", "10.20.20.37"],
    [250, 600, 210, "2. dapat alamat, DNS dijawab router", ""],
    [330, 210, 600, "3. buka situs http (uji captive portal)", ""],
    [400, 600, 210, "4. dialihkan ke wifi.kopisenja.lan/login", ""],
    [480, 210, 600, "5. ketik kode voucher (http-chap)", ""],
    [560, 600, 210, "6. cek: sandi, shared-users=1, sisa limit-uptime", ""],
  ];
  for (const [y, x1, x2, t] of lang) {
    b += arrow(x1 + (x2 > x1 ? 10 : -10), y, x2 + (x2 > x1 ? -14 : 14), y);
    b += `<rect x="${(x1 + x2) / 2 - t.length * 5.2}" y="${y - 36}" width="${t.length * 10.4}" height="28" fill="#ffffff"/>`;
    b += text((x1 + x2) / 2, y - 14, t, S({ size: 19, anchor: "middle", weight: 600 }));
  }
  b += box(420, 600, 360, 130, { fill: "#ffffff", r: 14, sw: 3 });
  b += text(600, 636, "aktif: /ip/hotspot/active", M({ size: 18, anchor: "middle" }));
  b += text(600, 668, "queue <hotspot-kode> 3M/6M", M({ size: 18, anchor: "middle" }));
  b += text(600, 700, "di bawah tamu-total", M({ size: 18, anchor: "middle" }));
  b += arrow(220, 790, 976, 790);
  b += `<rect x="370" y="754" width="460" height="28" fill="#ffffff"/>`;
  b += text(600, 776, "7. browsing, maks 6 Mbps turun / 3 Mbps naik", S({ size: 20, anchor: "middle", weight: 700 }));
  b += box(60, 830, 1080, 170, { fill: PINK, r: 16, sw: 3 });
  b += text(600, 870, "8. Kapan akses ditutup lagi?", { size: 24, weight: 800, anchor: "middle" });
  b += text(100, 910, "idle-timeout=15m: HP diam 15 menit, keluar, sisa waktu voucher aman", S({ size: 20 }));
  b += text(100, 945, "limit-uptime=2h: total waktu login semua sesi habis, kode tidak bisa dipakai lagi", S({ size: 20 }));
  b += text(100, 980, "Sebelum login: selain DNS, halaman login, dan walled garden, semua ditolak", S({ size: 20 }));
  return frame("Alur captive portal: HP tamu menyambung SSID dan mendapat DHCP, situs http dialihkan ke halaman login, kode voucher diperiksa, router membuat sesi aktif dan antrean dinamis 3M/6M di bawah tamu-total, akses ditutup lagi oleh idle-timeout atau limit-uptime", 1030, b, AH);
}

mkdirSync("public/studio/hotspot-wifi-kafe", { recursive: true });
for (const [name, draw] of Object.entries({ "denah-kanal": denah, "jaringan-tamu-pos": jaringan, "alur-captive-portal": alur })) {
  writeFileSync(`public/studio/hotspot-wifi-kafe/${name}.svg`, draw());
}
