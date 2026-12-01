// Diagrams for Studio Proyek "rakit-pc-lab-sekolah", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/rakit-pc-lab-sekolah.mjs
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
const arrow = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="5" stroke-linecap="round" marker-end="url(#ah)"/>`;
const circle = (cx, cy, r, { fill = "#ffffff", sw = 4 } = {}) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"/>`;
const S = (o = {}) => ({ size: 22, weight: 500, ...o });
const M = (o = {}) => ({ size: 18, weight: 500, mono: true, ...o });
const num = (x, y, n, r = 18) => circle(x, y, r, { fill: M3, sw: 3 }) + text(x, y + 8, n, { size: 22, weight: 800, anchor: "middle" });
const node = (x, y, w, h, title, lines = [], fill = "#ffffff") =>
  box(x, y, w, h, { fill, r: 16 }) + text(x + w / 2, y + 40, title, { size: 26, weight: 800, anchor: "middle" }) +
  lines.map((l, i) => text(x + w / 2, y + 74 + i * 28, l, S({ size: 20, anchor: "middle" }))).join("");
// A labelled link between two boxes: line plus a numbered tag in the middle.
const link = (x1, y1, x2, y2, n, label, dx = 28, anchor = "start", dy = 7) =>
  line(x1, y1, x2, y2, { sw: 5 }) + num((x1 + x2) / 2, (y1 + y2) / 2, n) +
  text((x1 + x2) / 2 + dx, (y1 + y2) / 2 + dy, label, S({ size: 19, weight: 700, anchor }));

function alurCekRakitan() {
  let b = text(600, 54, "Cek rakitan: semua jalur bertemu di motherboard", { size: 34, weight: 800, anchor: "middle" });
  b += node(450, 90, 300, 110, "Casing", ["form: mATX | ITX"]);
  b += node(40, 300, 280, 140, "CPU", ["socket AM5", "watt 88, iGPU ya"]);
  b += node(450, 300, 300, 140, "Motherboard", ["AM5, DDR5, mATX", "4 slot RAM, M.2 NVMe"], M1);
  b += node(880, 300, 280, 140, "RAM", ["DDR5", "2 keping"]);
  b += node(40, 560, 280, 110, "Grafis", ["iGPU atau kartu"]);
  b += node(450, 560, 300, 110, "SSD", ["antarmuka NVMe"]);
  b += link(320, 370, 450, 370, 1, "socket sama", 0, "middle", -33);
  b += link(750, 370, 880, 370, 2, "DDR + slot", 0, "middle", -33);
  b += link(600, 440, 600, 560, 3, "slot M.2 NVMe");
  b += link(180, 440, 180, 560, 4, "tanpa iGPU = wajib kartu");
  b += link(600, 200, 600, 300, 5, "form factor muat");
  // PSU and budget
  b += box(820, 520, 340, 170, { fill: M1, r: 16 }) + num(852, 556, 6);
  b += text(880, 564, "PSU", { size: 26, weight: 800 });
  b += text(846, 604, "beban = CPU + GPU + 100", M({ size: 18 }));
  b += text(846, 634, "minimal = beban x 1,4", M({ size: 18 }));
  b += text(846, 664, "188 W -> 263,2 -> 450 W", M({ size: 18, weight: 700 }));
  b += box(40, 720, 1120, 100, { fill: M3, r: 16 }) + num(78, 770, 7);
  b += text(112, 762, "Anggaran: total per unit x jumlah unit + suku cadang <= anggaran", S({ size: 22, weight: 800 }));
  b += text(112, 796, "Harga di CSV = contoh harga. Cek toko dan catat tanggalnya.", S({ size: 20 }));
  return frame("Urutan cek rakitan: 1 socket CPU dan papan, 2 generasi RAM dan jumlah slot, 3 slot M.2 NVMe, 4 grafis, 5 form factor casing, 6 daya PSU dengan cadangan 40 persen, 7 anggaran", 850, b);
}

function urutanRakit() {
  let b = text(600, 54, "Papan Micro-ATX: urutan pasang", { size: 34, weight: 800, anchor: "middle" });
  // board 244 x 244 mm drawn 560 x 560
  b += box(60, 90, 560, 560, { fill: M1, r: 10 });
  b += box(60, 120, 46, 250, { fill: "#ffffff", r: 6, sw: 3 });
  b += `<g transform="translate(89 245) rotate(-90)">${text(0, 0, "panel belakang: HDMI / DP", S({ size: 16, weight: 800, anchor: "middle" }))}</g>`;
  // EPS 8 pin
  b += box(150, 104, 90, 28, { fill: "#ffffff", r: 4, sw: 3 }) + text(195, 124, "EPS 8", M({ size: 15, weight: 800, anchor: "middle" })) + num(262, 118, 8, 15);
  // CPU_FAN
  b += box(400, 104, 70, 22, { fill: "#ffffff", r: 4, sw: 3 }) + text(435, 121, "CPU_FAN", M({ size: 12, weight: 800, anchor: "middle" })) + num(490, 115, 4, 15);
  // socket
  b += box(180, 170, 180, 180, { fill: "#ffffff", r: 8 }) + text(270, 252, "Socket", { size: 22, weight: 800, anchor: "middle" }) + text(270, 278, "AM5", M({ size: 18, anchor: "middle", weight: 700 }));
  b += `<path d="M188 178 L208 178 L188 198 Z" fill="${INK}"/>` + num(270, 318, 1);
  // RAM slots
  const slots = [["A1", false], ["A2", true], ["B1", false], ["B2", true]];
  slots.forEach(([n, on], i) => {
    const x = 410 + i * 34;
    b += box(x, 160, 22, 330, { fill: on ? M3 : "#ffffff", r: 4, sw: 3 }) + text(x + 11, 510, n, M({ size: 14, weight: 800, anchor: "middle" }));
  });
  b += num(461, 540, 3);
  // ATX 24 pin
  b += box(570, 190, 34, 200, { fill: "#ffffff", r: 4, sw: 3 }) + text(587, 300, "24", M({ size: 15, weight: 800, anchor: "middle" })) + num(587, 418, 8, 15);
  // M.2
  b += box(150, 380, 230, 26, { fill: "#ffffff", r: 4, sw: 3 }) + text(265, 399, "M.2 (jalur CPU)", M({ size: 14, weight: 800, anchor: "middle" })) + num(126, 393, 2, 15);
  // PCIe x16
  b += box(110, 450, 270, 22, { fill: "#ffffff", r: 4, sw: 3 }) + text(245, 467, "PCIe x16 (kosong)", M({ size: 13, weight: 800, anchor: "middle" }));
  b += box(110, 520, 270, 18, { fill: "#ffffff", r: 4, sw: 3 }) + text(245, 534, "PCIe x4", M({ size: 12, weight: 800, anchor: "middle" }));
  // front panel
  b += box(500, 600, 90, 28, { fill: "#ffffff", r: 4, sw: 3 }) + text(545, 620, "F_PANEL", M({ size: 13, weight: 800, anchor: "middle" })) + num(476, 614, 9, 15);
  b += box(380, 600, 80, 28, { fill: "#ffffff", r: 4, sw: 3 }) + text(420, 620, "USB", M({ size: 13, weight: 800, anchor: "middle" }));
  // step list
  const steps = [
    ["1", "CPU: segitiga ke segitiga, letakkan", true],
    ["2", "SSD M.2 di slot atas", true],
    ["3", "RAM di A2 dan B2 sampai klik", true],
    ["4", "Pendingin, kabel ke CPU_FAN", true],
    ["5", "I/O shield dan standoff casing", false],
    ["6", "Papan masuk, baut 6-32", false],
    ["7", "PSU, kipas ke filter bawah", false],
    ["8", "Kabel 24 pin dan EPS 8 pin", false],
    ["9", "Front panel, USB, audio", false],
  ];
  b += text(660, 110, "Di luar casing", S({ size: 22, weight: 800 }));
  steps.forEach(([n, s, out], i) => {
    const y = 150 + i * 52 + (out ? 0 : 60);
    b += num(684, y - 7, n) + text(716, y, s, S({ size: 21 }));
  });
  b += text(660, 362, "Di dalam casing", S({ size: 22, weight: 800 }));
  b += box(60, 680, 1100, 84, { r: 16, sw: 3 });
  b += text(84, 714, "Tanpa kartu grafis, monitor dicolok ke HDMI/DP di panel belakang papan.", S({ size: 20, weight: 700 }));
  b += text(84, 746, "Boot pertama DDR5 bisa lebih dari satu menit karena memory training. Tunggu.", S({ size: 20 }));
  return frame("Tata letak papan Micro-ATX dengan urutan pasang: 1 CPU, 2 SSD M.2, 3 RAM di slot A2 dan B2, 4 pendingin ke CPU_FAN, lalu di dalam casing 5 sampai 9: I/O shield, papan, PSU, kabel 24 pin dan EPS, front panel", 790, b);
}

function siklusPerawatan() {
  let b = text(600, 54, "Siklus perawatan lab", { size: 34, weight: 800, anchor: "middle" });
  b += node(380, 90, 440, 130, "1. Cek rutin tiap bulan", ["sudo ./cek-kesehatan.sh PC-LAB-01"], M1);
  b += node(780, 300, 380, 130, "2. Tambah ke log", ["perawatan.csv (+1 baris)"]);
  b += node(380, 510, 440, 130, "3. Baca laporan", ["python3 log_perawatan.py"], M1);
  b += node(40, 300, 380, 130, "4. Tindakan dicatat", ["bersih-debu, ganti-ssd"]);
  b += arrow(820, 170, 940, 296) + arrow(940, 434, 824, 560) + arrow(376, 560, 260, 434) + arrow(260, 296, 376, 170);
  b += box(480, 300, 240, 130, { fill: M3, r: 16 });
  b += text(600, 336, "Jadwal", { size: 24, weight: 800, anchor: "middle" });
  b += text(600, 368, "cek-rutin 30 hari", S({ size: 19, anchor: "middle" }));
  b += text(600, 396, "bersih-debu 90 hari", S({ size: 19, anchor: "middle" }));
  b += text(600, 422, "pasta termal tahunan", S({ size: 17, anchor: "middle" }));
  b += box(40, 680, 1120, 140, { r: 16, sw: 3 });
  b += text(64, 718, "Laporan menandai PERLU TINDAKAN bila:", S({ size: 22, weight: 800 }));
  b += text(64, 752, "jadwal terlambat  |  suhu beban naik 10 C atau lebih dari catatan pertama", S({ size: 20 }));
  b += text(64, 786, "SMART bukan PASSED  |  galat media bertambah  |  SSD terpakai 80% atau lebih", S({ size: 20 }));
  return frame("Siklus perawatan: cek rutin bulanan dengan cek-kesehatan.sh, baris ditambahkan ke perawatan.csv, log_perawatan.py membuat laporan, tindakan dicatat lagi di log", 850, b, AH);
}

const DIAGRAMS = { "alur-cek-rakitan": alurCekRakitan, "urutan-rakit": urutanRakit, "siklus-perawatan": siklusPerawatan };
mkdirSync("public/studio/rakit-pc-lab-sekolah", { recursive: true });
for (const [name, draw] of Object.entries(DIAGRAMS)) {
  writeFileSync(`public/studio/rakit-pc-lab-sekolah/${name}.svg`, draw());
  console.log(name);
}
