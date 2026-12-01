// Diagrams for Studio Proyek "server-sekolah-debian", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/server-sekolah-debian.mjs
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
const S = (o = {}) => ({ size: 22, weight: 500, ...o });
const M = (o = {}) => ({ size: 18, weight: 600, mono: true, ...o });
const node = (x, y, w, h, title, lines = [], fill = "#ffffff", mono = false) =>
  box(x - w / 2, y, w, h, { fill, r: 16 }) + text(x, y + 38, title, { size: 25, weight: 800, anchor: "middle" }) +
  lines.map((l, i) => text(x, y + 72 + i * 28, l, S({ size: 20, anchor: "middle", mono }))).join("");
const label = (x, y, s, size = 17) => `<rect x="${x - s.length * size * 0.31}" y="${y - size - 2}" width="${s.length * size * 0.62}" height="${size + 10}" fill="#ffffff"/>` + text(x, y, s, M({ size, anchor: "middle" }));

function topologi() {
  let b = text(600, 56, "Lab sekolah: satu server, banyak layanan", { size: 32, weight: 800, anchor: "middle" });
  b += node(600, 90, 300, 100, "Internet", ["lewat NAT laptop / ISP"]);
  b += line(600, 190, 600, 240);
  b += node(600, 240, 360, 100, "Router lab", ["192.168.10.1 (gateway)"], M1, true);
  // switch / LAN bus
  b += line(600, 340, 600, 390);
  b += box(120, 390, 960, 50, { fill: INK, r: 10, sw: 3 }) + text(600, 424, "LAN 192.168.10.0/24 (NAT Network lab-sekolah)", { size: 21, weight: 700, anchor: "middle", fill: "#ffffff" });
  // server
  b += line(320, 440, 320, 490);
  b += box(60, 490, 520, 440, { fill: M3, r: 18 });
  b += text(320, 530, "srv.sekolah.test", { size: 27, weight: 800, anchor: "middle" });
  b += text(320, 562, "Debian 13, 192.168.10.10 (statis)", M({ anchor: "middle" }));
  const svc = [["kea-dhcp4-server", "DHCP", "67/udp"], ["named", "DNS", "53"], ["apache2", "web HTTPS", "80, 443/tcp"], ["mariadb", "database", "127.0.0.1:3306"], ["smbd", "folder guru", "445/tcp"], ["chrony", "waktu", "123/udp"]];
  svc.forEach(([u, n, p], i) => {
    const y = 590 + i * 50;
    b += box(84, y, 472, 42, { fill: "#ffffff", r: 10, sw: 3 });
    b += text(100, y + 29, u, M({ size: 17 })) + text(290, y + 29, n, S({ size: 18, weight: 700 })) + text(540, y + 29, p, M({ size: 15, anchor: "end" }));
  });
  b += text(320, 912, "ufw: hanya port di atas yang dibuka", S({ size: 19, anchor: "middle", weight: 700 }));
  // clients
  b += line(760, 440, 760, 490) + line(1000, 440, 1000, 490);
  b += node(760, 490, 260, 160, "PC lab", ["DHCP dari pool", ".100 - .200", "DNS 192.168.10.10"], "#ffffff");
  b += node(1000, 490, 200, 160, "Printer", ["reservasi MAC", "08:00:27:aa:bb:cc", "selalu .50"], "#ffffff");
  b += box(640, 690, 500, 220, { fill: "#ffffff", r: 16, sw: 3 });
  b += text(890, 728, "Dari PC lab, penguji membuka:", S({ size: 20, anchor: "middle", weight: 800 }));
  ["https://www.sekolah.test/siswa.php", "https://elearning.sekolah.test", "\\\\srv.sekolah.test\\guru", "nslookup / ipconfig /all"].forEach((s, i) => { b += text(890, 768 + i * 36, s, M({ size: 18, anchor: "middle" })); });
  b += box(60, 960, 1080, 60, { fill: PINK, r: 14, sw: 3 }) + text(600, 998, "Di luar pool: .0 network, .1 gateway, .10 server, .50 printer, .255 broadcast", S({ size: 21, anchor: "middle", weight: 700 }));
  return frame("Topologi lab sekolah: internet ke router lab 192.168.10.1, LAN 192.168.10.0/24. Server srv.sekolah.test 192.168.10.10 menjalankan Kea DHCP, BIND9 DNS, Apache2 HTTPS, MariaDB lokal, Samba, dan chrony di balik ufw. PC lab mendapat IP dari pool .100-.200, printer mendapat .50 lewat reservasi MAC", 1050, b, AH);
}

function alurDns() {
  let b = text(600, 56, "Dua jalan jawaban di BIND9 server sekolah", { size: 32, weight: 800, anchor: "middle" });
  b += node(600, 90, 340, 100, "PC lab", ["resolver: 192.168.10.10"]);
  b += arrow(520, 190, 330, 290) + arrow(680, 190, 870, 290);
  b += label(400, 238, "www.sekolah.test?") + label(800, 238, "deb.debian.org?");
  b += box(330, 290, 540, 80, { fill: M3, r: 16 }) + text(600, 326, "named di srv (192.168.10.10)", { size: 24, weight: 800, anchor: "middle" }) + text(600, 356, "allow-recursion: 127.0.0.1, 192.168.10.0/24", M({ size: 16, anchor: "middle" }));
  // kiri: otoritatif
  b += box(60, 420, 500, 430, { fill: M1, r: 18 });
  b += text(310, 460, "Nama milik zona sekolah.test", { size: 23, weight: 800, anchor: "middle" });
  b += text(310, 490, "dijawab dari berkas, flag aa", S({ size: 19, anchor: "middle" }));
  b += box(90, 510, 440, 150, { fill: "#ffffff", r: 12, sw: 3 });
  b += text(110, 545, "db.sekolah.test", M({ size: 18 }));
  b += text(110, 585, "www  IN CNAME  srv", M({ size: 18 }));
  b += text(110, 620, "srv  IN A      192.168.10.10", M({ size: 18 }));
  b += arrow(310, 670, 310, 720);
  b += box(90, 720, 440, 110, { fill: "#ffffff", r: 12, sw: 3 });
  b += text(310, 755, "ANSWER SECTION", S({ size: 19, anchor: "middle", weight: 800 }));
  b += text(310, 785, "www -> CNAME srv", M({ size: 17, anchor: "middle" }));
  b += text(310, 812, "srv -> A 192.168.10.10", M({ size: 17, anchor: "middle" }));
  // kanan: forwarder
  b += box(640, 420, 500, 430, { fill: "#ffffff", r: 18 });
  b += text(890, 460, "Nama internet", { size: 23, weight: 800, anchor: "middle" });
  b += text(890, 490, "tidak ada di zona, diteruskan", S({ size: 19, anchor: "middle" }));
  b += box(690, 520, 400, 70, { fill: M1, r: 12, sw: 3 }) + text(890, 563, "cache kosong?", S({ size: 21, anchor: "middle", weight: 700 }));
  b += arrow(890, 590, 890, 650);
  b += box(690, 650, 400, 70, { fill: "#ffffff", r: 12, sw: 3 }) + text(890, 693, "forwarders 1.1.1.1, 8.8.8.8", M({ size: 18, anchor: "middle" }));
  b += arrow(890, 720, 890, 770);
  b += box(690, 770, 400, 60, { fill: "#ffffff", r: 12, sw: 3 }) + text(890, 808, "jawaban disimpan di cache", S({ size: 20, anchor: "middle", weight: 700 }));
  b += box(60, 880, 1080, 66, { fill: PINK, r: 14, sw: 3 }) + text(600, 922, "Penanya dari luar 192.168.10.0/24 minta nama internet? Ditolak: REFUSED.", S({ size: 21, anchor: "middle", weight: 700 }));
  return frame("Alur DNS: PC lab bertanya ke named di server. Nama di zona sekolah.test dijawab dari berkas zona dengan flag aa, www mengikuti CNAME ke srv lalu A 192.168.10.10. Nama internet seperti deb.debian.org diteruskan ke forwarder 1.1.1.1 dan 8.8.8.8 lalu di-cache. Penanya di luar LAN ditolak allow-recursion", 980, b, AH);
}

function rantai() {
  let b = text(600, 56, "Kenapa PC lab percaya https://www.sekolah.test", { size: 32, weight: 800, anchor: "middle" });
  // CA
  b += box(60, 100, 460, 250, { fill: M3, r: 18 });
  b += text(290, 140, "CA Lab (di /root/ca)", { size: 25, weight: 800, anchor: "middle" });
  b += text(90, 182, "ca-sekolah.key", M({ size: 19 })) + text(495, 182, "RAHASIA", { size: 18, weight: 800, anchor: "end" });
  b += text(90, 216, "ca-sekolah.crt", M({ size: 19 })) + text(495, 216, "dibagikan", S({ size: 18, anchor: "end" }));
  b += text(90, 256, "CA:TRUE, keyCertSign", M({ size: 17 }));
  b += text(90, 290, "berlaku 5 tahun", S({ size: 19 }));
  b += text(90, 324, "dibuat sekali oleh buat-ca.sh", S({ size: 19 }));
  // server cert
  b += box(680, 100, 460, 250, { fill: M1, r: 18 });
  b += text(910, 140, "Sertifikat web server", { size: 25, weight: 800, anchor: "middle" });
  b += text(705, 182, "/etc/ssl/certs/sekolah.crt", M({ size: 18 }));
  b += text(705, 216, "/etc/ssl/private/sekolah.key (600)", M({ size: 17 }));
  b += text(705, 256, "SAN: www, sekolah.test, elearning", M({ size: 17 }));
  b += text(705, 290, "serverAuth, CA:FALSE", M({ size: 17 }));
  b += text(705, 324, "berlaku 1 tahun", S({ size: 19 }));
  b += arrow(520, 225, 672, 225);
  b += label(600, 205, "tanda tangan", 16);
  // flows
  b += arrow(910, 350, 910, 440);
  b += label(910, 400, "dikirim Apache saat TLS", 17);
  b += arrow(290, 350, 290, 440, { dash: "12 10" });
  b += label(290, 400, "dipasang sekali di klien", 17);
  b += box(60, 440, 1080, 230, { fill: "#ffffff", r: 18 });
  b += text(600, 482, "Browser di PC lab", { size: 25, weight: 800, anchor: "middle" });
  b += text(100, 528, "1. Toko sertifikat tepercaya berisi ca-sekolah.crt (Trusted Root / update-ca-certificates)", S({ size: 19 }));
  b += text(100, 566, "2. Server mengirim sekolah.crt; tanda tangannya dicek dengan kunci publik CA Lab", S({ size: 19 }));
  b += text(100, 604, "3. Nama di address bar harus ada di SAN, tanggal harus berlaku (jam benar)", S({ size: 19 }));
  b += text(100, 642, "4. Semua cocok: gembok tanpa peringatan. Satu gagal: peringatan merah", S({ size: 19, weight: 700 }));
  b += box(60, 700, 1080, 66, { fill: PINK, r: 14, sw: 3 }) + text(600, 742, "Kunci CA bocor = siapa pun bisa memalsukan situs yang dipercaya PC lab.", S({ size: 21, anchor: "middle", weight: 700 }));
  return frame("Rantai kepercayaan HTTPS: CA Lab di /root/ca menandatangani sertifikat web server sekolah.crt dengan SAN www, sekolah.test, dan elearning. Sertifikat CA dipasang sekali di PC lab. Saat TLS, Apache mengirim sekolah.crt, browser mengecek tanda tangan, nama di SAN, dan tanggal. Kunci CA harus tetap rahasia", 800, b, AH);
}

mkdirSync("public/studio/server-sekolah-debian", { recursive: true });
for (const [name, draw] of Object.entries({ "topologi-lab": topologi, "alur-dns": alurDns, "rantai-sertifikat": rantai })) {
  writeFileSync(`public/studio/server-sekolah-debian/${name}.svg`, draw());
}
