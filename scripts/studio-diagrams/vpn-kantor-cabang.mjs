// Diagrams for Studio Proyek "vpn-kantor-cabang", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/vpn-kantor-cabang.mjs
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
const label = (x, y, s, size = 17) => `<rect x="${x - s.length * size * 0.31}" y="${y - size - 2}" width="${s.length * size * 0.62}" height="${size + 10}" fill="#ffffff"/>` + text(x, y, s, M({ size, anchor: "middle" }));

const gw = (x, nama, sub, rows, peers) => {
  let b = box(x, 380, 420, 350, { fill: M3, r: 18 });
  b += text(x + 210, 420, nama, { size: 27, weight: 800, anchor: "middle" }) + text(x + 210, 448, sub, S({ size: 19, anchor: "middle" }));
  rows.forEach(([k, v], i) => { b += text(x + 24, 490 + i * 32, k, M({ size: 17 })) + text(x + 396, 490 + i * 32, v, M({ size: 17, anchor: "end" })); });
  b += box(x + 18, 588, 384, 124, { fill: "#ffffff", r: 12, sw: 3 }) + text(x + 34, 616, "AllowedIPs peer:", S({ size: 17, weight: 800 }));
  peers.forEach((p, i) => { b += text(x + 34, 645 + i * 26, p, M({ size: 16 })); });
  return b;
};
const lan = (x, judul, pc, ket) =>
  box(x, 790, 420, 130, { fill: M1, r: 16 }) + text(x + 210, 828, judul, { size: 23, weight: 800, anchor: "middle" }) +
  text(x + 210, 862, pc, M({ size: 18, anchor: "middle" })) + text(x + 210, 892, ket, S({ size: 18, anchor: "middle" }));

function topologi() {
  let b = text(600, 52, "CV Arunika Niaga: pusat, cabang, dan staf jarak jauh", { size: 32, weight: 800, anchor: "middle" });
  b += box(60, 90, 1080, 56, { fill: INK, r: 10, sw: 3 }) + text(600, 127, "Internet tiruan 203.0.113.0/24 (NAT Network wan-lab, gateway .1)", { size: 22, weight: 700, anchor: "middle", fill: "#ffffff" });
  // laptop
  b += box(400, 196, 400, 128, { fill: "#ffffff", r: 16 });
  b += text(600, 232, "Laptop Andi (road warrior)", { size: 23, weight: 800, anchor: "middle" });
  b += text(600, 264, "kantor: 10.99.0.10/32", M({ size: 17, anchor: "middle" }));
  b += text(600, 292, "AllowedIPs 10.99.0.1/32, 192.168.10.0/24", M({ size: 15, anchor: "middle" }));
  b += line(600, 146, 600, 196, { dash: "8 8" });
  // gateways
  b += line(270, 146, 270, 380) + line(930, 146, 930, 380);
  b += label(270, 175, "enp0s3", 16) + label(930, 175, "enp0s3", 16);
  b += gw(60, "hq-gw", "kantor pusat, Semarang", [["WAN", "203.0.113.10"], ["wg0", "10.99.0.1/24 :51820"], ["lan0", "192.168.10.1/24"]],
    ["cabang  10.99.0.2/32, 192.168.20.0/24", "andi    10.99.0.10/32"]);
  b += gw(720, "cabang-gw", "kantor cabang, Solo", [["WAN", "203.0.113.20"], ["wg0", "10.99.0.2/32"], ["lan0", "192.168.20.1/24"]],
    ["pusat   10.99.0.1/32, 192.168.10.0/24", "Endpoint 203.0.113.10:51820", "PersistentKeepalive 25"]);
  // tunnels
  b += `<line x1="480" y1="520" x2="720" y2="520" stroke="${M3}" stroke-width="16" stroke-linecap="round"/>` + line(480, 520, 720, 520, { sw: 3, dash: "10 8" });
  b += text(600, 498, "WireGuard", S({ size: 18, anchor: "middle", weight: 800 })) + text(600, 556, "cabang memanggil", S({ size: 16, anchor: "middle" }));
  b += arrow(500, 324, 420, 374, { sw: 4, dash: "10 8" });
  b += label(560, 360, "VPN split tunnel", 15);
  // LANs
  b += line(270, 730, 270, 790) + line(930, 730, 930, 790);
  b += label(270, 766, "veth lan0 <-> netns pc", 15) + label(930, 766, "veth lan0 <-> netns pc", 15);
  b += lan(60, "LAN pusat 192.168.10.0/24", "server intranet 192.168.10.20", "web :80 (lan-sim.sh ... web)");
  b += lan(720, "LAN cabang 192.168.20.0/24", "PC kasir 192.168.20.50", "PC tiruan di netns pc");
  b += box(60, 950, 1080, 64, { fill: PINK, r: 14, sw: 3 }) + text(600, 990, "Masquerade hanya LAN ke internet. Antarkantor tanpa NAT: alamat asli terlihat di firewall dan log.", S({ size: 20, anchor: "middle", weight: 700 }));
  return frame("Topologi: internet tiruan 203.0.113.0/24. hq-gw 203.0.113.10 dengan wg0 10.99.0.1/24 port 51820 dan LAN 192.168.10.0/24 berisi server intranet 192.168.10.20. cabang-gw 203.0.113.20 dengan wg0 10.99.0.2 dan LAN 192.168.20.0/24 berisi PC 192.168.20.50. Terowongan WireGuard dari cabang ke pusat, laptop Andi 10.99.0.10 tersambung ke pusat lewat split tunnel. AllowedIPs setiap peer tertulis di setiap gateway", 1040, b, AH);
}

function alurPaket() {
  let b = text(600, 52, "Jalur paket di hq-gw (nftables)", { size: 32, weight: 800, anchor: "middle" });
  // ingress
  b += box(60, 90, 300, 96, { fill: "#ffffff", r: 14 }) + text(210, 128, "Paket masuk", { size: 23, weight: 800, anchor: "middle" }) + text(210, 162, "enp0s3 / wg0 / lan0", M({ size: 17, anchor: "middle" }));
  b += arrow(360, 138, 440, 138);
  b += box(440, 90, 320, 96, { fill: M1, r: 14 }) + text(600, 128, "Keputusan rute", { size: 23, weight: 800, anchor: "middle" }) + text(600, 162, "tujuan = gateway ini?", S({ size: 18, anchor: "middle" }));
  // input
  b += arrow(520, 186, 300, 250); b += label(390, 228, "ya", 17);
  b += box(60, 250, 500, 300, { fill: M3, r: 16 });
  b += text(310, 286, "chain input  (policy drop)", { size: 22, weight: 800, anchor: "middle" });
  ["ping > 5/s  -> drop", "established,related -> accept", "invalid -> drop", "lo, ICMPv6 -> accept", "ping -> accept", "UDP 51820 -> accept", "SSH dari @ssh_izin, 10/menit -> accept", "counter + log nft-in-drop (10/menit)"].forEach((s, i) => { b += text(84, 322 + i * 28, s, M({ size: 16 })); });
  // forward
  b += arrow(680, 186, 900, 250); b += label(800, 228, "bukan", 17);
  b += box(640, 250, 500, 300, { fill: M3, r: 16 });
  b += text(890, 286, "chain forward  (policy drop)", { size: 22, weight: 800, anchor: "middle" });
  ["ke wg0: MSS = MTU rute", "established,related -> accept", "lan0 -> enp0s3, lan0 -> wg0: accept", "wg0 cabang -> .20: TCP 80,443,445, ping", "wg0 klien VPN -> .20: TCP 80,443, ping", "wg0 -> wg0: tidak ada aturan", "counter + log nft-fwd-drop"].forEach((s, i) => { b += text(664, 322 + i * 28, s, M({ size: 16 })); });
  // local process + wg loop
  b += arrow(310, 550, 310, 610);
  b += box(60, 610, 500, 120, { fill: "#ffffff", r: 14 }) + text(310, 648, "Proses lokal", { size: 22, weight: 800, anchor: "middle" });
  b += text(310, 680, "sshd, modul WireGuard", M({ size: 17, anchor: "middle" })) + text(310, 708, "UDP 51820 didekripsi menjadi paket baru", S({ size: 17, anchor: "middle" }));
  b += `<path d="M60 690 H 32 V 150 H 52" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="10 8" marker-end="url(#ah)"/>`;
  b += `<text x="22" y="420" font-size="15" font-weight="700" text-anchor="middle" fill="${INK}" transform="rotate(-90 22 420)">didekripsi, masuk lagi lewat wg0</text>`;
  // postrouting
  b += arrow(890, 550, 890, 610);
  b += box(640, 610, 500, 120, { fill: M1, r: 14 }) + text(890, 648, "postrouting (ip nat)", { size: 22, weight: 800, anchor: "middle" });
  b += text(890, 680, "oif enp0s3, src 192.168.10.0/24", M({ size: 16, anchor: "middle" })) + text(890, 708, "-> masquerade jadi 203.0.113.10", M({ size: 16, anchor: "middle" }));
  // examples
  b += box(60, 770, 1080, 200, { fill: "#ffffff", r: 16, sw: 3 });
  b += text(84, 806, "Contoh", { size: 22, weight: 800 });
  [["192.168.20.50 -> 192.168.10.20:80 lewat wg0", "forward: cabang ke server -> lolos"],
   ["203.0.113.20 -> 203.0.113.10:22", "input: bukan @ssh_izin -> log, drop"],
   ["10.99.0.10 -> 192.168.20.50 (AllowedIPs diubah)", "forward: wg0 ke wg0 -> drop"],
   ["192.168.10.20 -> 1.1.1.1", "forward lolos, postrouting masquerade"]].forEach(([a, z], i) => {
    b += text(84, 844 + i * 32, a, M({ size: 16 })) + text(1116, 844 + i * 32, z, S({ size: 17, anchor: "end" }));
  });
  return frame("Jalur paket di hq-gw: paket masuk, keputusan rute. Untuk gateway sendiri masuk chain input dengan policy drop: batas ping, established, UDP 51820, SSH terbatas, log. Paket WireGuard didekripsi lalu masuk lagi lewat wg0. Paket yang lewat masuk chain forward dengan policy drop: LAN pusat bebas keluar, cabang dan klien VPN hanya ke port tertentu di server 192.168.10.20. Postrouting melakukan masquerade untuk LAN pusat ke internet", 1000, b, AH);
}

mkdirSync("public/studio/vpn-kantor-cabang", { recursive: true });
for (const [name, draw] of Object.entries({ topologi, "alur-paket": alurPaket })) {
  writeFileSync(`public/studio/vpn-kantor-cabang/${name}.svg`, draw());
}
