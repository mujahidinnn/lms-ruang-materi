// Diagrams for Studio Proyek "pbx-kantor-asterisk", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/pbx-kantor-asterisk.mjs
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

// label with white backing so it sits cleanly on lines
const tag = (x, y, s, o = {}) => {
  const size = o.size ?? 19, w = s.length * size * (o.mono ? 0.62 : 0.55) + 16;
  return `<rect x="${x - w / 2}" y="${y - size - 4}" width="${w}" height="${size + 12}" fill="#ffffff"/>` + text(x, y, s, { size, weight: o.weight ?? 600, anchor: "middle", mono: o.mono });
};

function topologi() {
  let b = text(600, 56, "Topologi PBX PT Tirta Kencana: semua di satu LAN", { size: 32, weight: 800, anchor: "middle" });
  b += node(600, 90, 300, 100, "Internet / ISP", ["tidak ada port diteruskan"]);
  b += line(600, 190, 600, 240, { sw: 5 }) + cross(600, 215) + text(625, 222, "5060 & RTP tertutup dari luar", S({ size: 18, weight: 700 }));
  b += node(600, 240, 360, 100, "Router kantor", ["192.168.30.1, DHCP .100-.200"]);
  b += line(600, 340, 600, 390, { sw: 5 });
  b += box(150, 390, 900, 64, { fill: M1, r: 14 }) + text(600, 432, "Switch LAN 192.168.30.0/24 (100 Mbps)", { size: 24, weight: 800, anchor: "middle" });
  // server
  b += line(600, 454, 600, 520, { sw: 5 });
  b += box(390, 520, 420, 210, { fill: M3, r: 18 });
  b += text(600, 560, "srv-pbx 192.168.30.5", { size: 26, weight: 800, anchor: "middle" });
  b += text(600, 594, "Debian 13 + Asterisk 22 LTS", S({ anchor: "middle", weight: 700 }));
  b += text(600, 628, "UDP 5060 SIP (CS3)", M({ anchor: "middle" }));
  b += text(600, 656, "UDP 10000-20000 RTP (EF)", M({ anchor: "middle" }));
  b += text(600, 684, "nftables + fail2ban", M({ anchor: "middle" }));
  b += text(600, 712, "voicemail, IVR 700", M({ anchor: "middle" }));
  // PCs
  b += line(260, 454, 200, 520, { sw: 5 });
  b += node(190, 520, 280, 140, "PC staf", ["MicroSIP / Zoiper", "101 Rina, 102 Dodi ..."]);
  // Wi-Fi
  b += line(940, 454, 1000, 520, { sw: 5 });
  b += node(1010, 520, 280, 140, "AP Wi-Fi kantor", ["WMM: EF didahulukan", "HP staf: Linphone"]);
  // call path
  b += box(60, 780, 1080, 260, { fill: "#ffffff", r: 16, sw: 3 });
  b += text(600, 820, "Panggilan 102 ke 106: dua kaki, suara selalu lewat PBX (direct_media=no)", { size: 23, weight: 800, anchor: "middle" });
  const leg = (x, t) => box(x - 110, 850, 220, 70, { fill: M1, r: 12, sw: 3 }) + text(x, 894, t, { size: 22, weight: 800, anchor: "middle" });
  b += leg(220, "102 (PC)") + leg(600, "PBX") + leg(980, "106 (HP)");
  b += arrow(334, 870, 482, 870) + arrow(486, 900, 338, 900);
  b += arrow(714, 870, 862, 870) + arrow(866, 900, 718, 900);
  b += text(410, 950, "kaki 1: 87,2 kbps/arah", S({ size: 18, anchor: "middle" }));
  b += text(790, 950, "kaki 2: 87,2 kbps/arah", S({ size: 18, anchor: "middle" }));
  b += text(600, 1000, "8 panggilan bersamaan = 16 kaki = 1.395,2 kbps per arah di NIC server (G.722, ptime 20)", S({ size: 20, anchor: "middle", weight: 700 }));
  return frame("Topologi kantor: internet ke router kantor tanpa port yang diteruskan, switch LAN 192.168.30.0/24 menghubungkan PC staf dengan softphone, AP Wi-Fi untuk HP staf, dan server PBX 192.168.30.5 dengan SIP 5060 dan RTP 10000-20000; panggilan antarstaf punya dua kaki lewat PBX", 1070, b, AH);
}

function tangga() {
  let b = "";
  const X = { a: 180, p: 600, c: 1020 };
  let y = 180;
  const msg = (from, to, s, o = {}) => {
    const d = to > from ? 1 : -1;
    const r = arrow(from + d * 8, y, to - d * 14, y, { dash: o.dash, sw: o.sw }) + tag((from + to) / 2, y - 10, s, { mono: true, size: 17 });
    y += o.gap ?? 54; return r;
  };
  const sec = (s) => { const r = text(810, y - 4, s, S({ size: 18, weight: 800, anchor: "middle" })); y += 34; return r; };
  b += sec("registrasi saat aplikasi dibuka");
  b += msg(X.a, X.p, "REGISTER") + msg(X.p, X.a, "401 Unauthorized (nonce)") + msg(X.a, X.p, "REGISTER + Authorization") + msg(X.p, X.a, "200 OK");
  b += sec("panggilan: dua dialog SIP terpisah");
  b += msg(X.a, X.p, "INVITE 102 (SDP: g722 alaw ulaw)") + msg(X.p, X.a, "401 Unauthorized") + msg(X.a, X.p, "ACK") + msg(X.a, X.p, "INVITE + Authorization");
  b += msg(X.p, X.a, "100 Trying", { gap: 0 }) + msg(X.p, X.c, "INVITE (SDP dari PBX)");
  b += msg(X.c, X.p, "180 Ringing", { gap: 0 }) + msg(X.p, X.a, "180 Ringing") ;
  b += msg(X.c, X.p, "200 OK (SDP: g722)") + msg(X.p, X.c, "ACK", { gap: 0 }) + msg(X.p, X.a, "200 OK (SDP: g722)") + msg(X.a, X.p, "ACK");
  // RTP band
  b += box(70, y - 30, 1060, 110, { fill: "#f3f3ef", r: 14, sw: 3, dash: "10 8" });
  b += arrow(X.a + 8, y, X.p - 14, y, { sw: 6 }) + arrow(X.p + 8, y, X.c - 14, y, { sw: 6 });
  b += arrow(X.c - 8, y + 44, X.p + 14, y + 44, { sw: 6 }) + arrow(X.p - 8, y + 44, X.a + 14, y + 44, { sw: 6 });
  b += tag(390, y + 30, "RTP UDP 10000-20000, DSCP EF", { size: 17 }) + tag(810, y + 30, "50 paket/detik tiap arah", { size: 17 });
  y += 130;
  b += msg(X.c, X.p, "BYE") + msg(X.p, X.c, "200 OK", { gap: 0 }) + msg(X.p, X.a, "BYE") + msg(X.a, X.p, "200 OK");
  let head = text(600, 50, "Tangga SIP: 101 menelepon 102 lewat Asterisk", { size: 30, weight: 800, anchor: "middle" });
  for (const [x, t, f] of [[X.a, "101 (MicroSIP)", M1], [X.p, "Asterisk (B2BUA)", M3], [X.c, "102 (Linphone)", M1]])
    head += box(x - 140, 80, 280, 56, { fill: f, r: 14 }) + text(x, 117, t, { size: 22, weight: 800, anchor: "middle" }) + line(x, 136, x, y - 30, { sw: 3, dash: "6 8" });
  b = head + b;
  return frame("Diagram tangga SIP: 101 mendaftar dengan REGISTER, tantangan 401, lalu 200 OK; panggilan INVITE ke Asterisk dijawab 401, dikirim ulang dengan Authorization, Asterisk membuat INVITE baru ke 102, 180 Ringing dan 200 OK diteruskan, ACK, RTP dua arah lewat Asterisk, lalu BYE dari 102 diteruskan ke 101", y + 40, b, AH);
}

function alurDialplan() {
  let b = text(600, 56, "Alur dialplan [kantor] dan [ivr-depan]", { size: 32, weight: 800, anchor: "middle" });
  const col = (x, t, sub) => box(x - 170, 100, 340, 90, { fill: M3, r: 16 }) + text(x, 138, t, { size: 26, weight: 800, anchor: "middle" }) + text(x, 172, sub, M({ size: 18, anchor: "middle" }));
  b += col(200, "Tekan 101-199", "_1XX") + col(600, "Tekan 601-603", "_60[1-9]") + col(1000, "Tekan 700", "IVR");
  const st = (x, y, t, l2, fill = "#ffffff", w = 320) => box(x - w / 2, y, w, l2 ? 84 : 60, { fill, r: 14, sw: 3 }) + text(x, y + 38, t, { size: 21, weight: 800, anchor: "middle" }) + (l2 ? text(x, y + 68, l2, M({ size: 16, anchor: "middle" })) : "");
  // staf
  b += arrow(200, 190, 200, 226) + st(200, 230, "Sedang bicara?", "DEVICE_STATE = INUSE", M1);
  b += arrow(200, 314, 200, 346) + tag(232, 336, "tidak", { size: 16 });
  b += st(200, 350, "Dial 20 detik", "PJSIP/${EXTEN}");
  b += arrow(200, 434, 200, 466) + st(200, 470, "DIALSTATUS = BUSY?", "", M1);
  b += arrow(150, 530, 110, 596) + tag(112, 566, "ya", { size: 16 }) + arrow(250, 530, 290, 596) + tag(296, 566, "tidak", { size: 16 });
  b += line(40, 272, 12, 272) + line(12, 272, 12, 642) + arrow(12, 642, 22, 642, { sw: 4 }) + tag(30, 340, "ya", { size: 16 });
  b += st(115, 600, "Voicemail", "salam b (sibuk)", "#ffffff", 180) + st(290, 600, "Voicemail", "salam u", "#ffffff", 160);
  // grup
  b += arrow(600, 190, 600, 236) + st(600, 240, "Ada GRUP_60x?", "", M1);
  b += arrow(560, 300, 530, 376) + tag(530, 342, "ya", { size: 17 }) + arrow(690, 300, 740, 376) + tag(730, 342, "tidak", { size: 17 });
  b += st(530, 380, "Dial semua 25 detik", "GRUP_601: 102&103&...", "#ffffff", 260) + st(755, 380, "pbx-invalid", "", "#ffffff", 160);
  b += arrow(530, 464, 530, 500) + st(530, 504, "Voicemail grup", "601@kantor", "#ffffff", 240);
  // ivr
  b += arrow(1000, 190, 1000, 236) + st(1000, 240, "Salam + tunggu 5 dtk", "Background, WaitExten", "#ffffff", 300);
  const opt = (y, k, t) => box(870, y, 260, 46, { fill: M1, r: 10, sw: 3 }) + text(890, y + 31, k, M({ size: 18 })) + text(940, y + 31, t, S({ size: 18 }));
  b += arrow(1000, 324, 1000, 356);
  b += opt(360, "1", "ke 601 penjualan") + opt(414, "2", "ke 602 keuangan") + opt(468, "3", "ke 603 gudang") + opt(522, "0", "ke 101 resepsionis");
  b += opt(576, "i", "salah: ulangi menu") + opt(630, "t", "diam: ke 101");
  b += text(1000, 712, "lebih dari 3 kali salah: ke 101", S({ size: 18, anchor: "middle", weight: 700 }));
  b += box(60, 760, 1080, 120, { fill: PINK, r: 16, sw: 3 });
  b += text(600, 800, "Tidak ada di [kantor]: pola 0X. (nomor luar) dan 00X. (internasional)", S({ size: 21, anchor: "middle", weight: 800 }));
  b += text(600, 840, "Nomor luar dijawab 404 Not Found. Akun yang dibobol pun tidak bisa membuat tagihan.", S({ size: 20, anchor: "middle" }));
  return frame("Alur dialplan: 101-199 berdering 20 detik lalu voicemail dengan salam sibuk atau tidak ada; 601-603 membunyikan semua anggota grup 25 detik lalu voicemail grup; 700 memutar salam IVR, tombol 1 2 3 ke grup, 0 dan diam ke resepsionis, tombol salah mengulang menu; tidak ada pola nomor luar", 910, b, AH);
}

mkdirSync("public/studio/pbx-kantor-asterisk", { recursive: true });
for (const [name, draw] of Object.entries({ "topologi-kantor": topologi, "tangga-sip": tangga, "alur-dialplan": alurDialplan })) {
  writeFileSync(`public/studio/pbx-kantor-asterisk/${name}.svg`, draw());
}
