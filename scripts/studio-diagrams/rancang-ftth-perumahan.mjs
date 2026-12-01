// Diagrams for Studio Proyek "rancang-ftth-perumahan", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/rancang-ftth-perumahan.mjs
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
const circle = (cx, cy, r, { fill = "#ffffff", sw = 4 } = {}) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"/>`;

const M = (o = {}) => ({ size: 18, weight: 500, mono: true, ...o });

const PINK = "#f4b6c2";

function topologi() {
  let b = text(600, 58, "Topologi FTTH Perumahan Griya Matcha: OLT > ODC > ODP > ONT", { size: 32, weight: 800, anchor: "middle" });
  // OLT
  b += node(160, 110, 240, 150, "OLT di POP", ["5 port PON", "SFP GPON B+"], M3);
  b += line(280, 185, 440, 185, { sw: 6 });
  b += text(360, 168, "feeder 12 core", S({ size: 19, anchor: "middle", weight: 700 }));
  b += text(360, 290, "3.2 km, 5 core terpakai", S({ size: 19, anchor: "middle" }));
  b += line(360, 192, 360, 268, { sw: 2, dash: "4 6" });
  // ODC
  b += node(560, 110, 240, 150, "ODC gerbang", ["5 splitter 1:4", "S1 sampai S5"], M1);
  // ODP cluster
  const blok = ["A", "B", "C", "D", "E", "F"];
  blok.forEach((k, i) => {
    const y = 96 + i * 62;
    b += line(680, 185, 800, y + 22, { sw: 3 });
    b += box(800, y, 170, 44, { fill: "#ffffff", r: 10, sw: 3 }) + text(885, y + 30, `Blok ${k}: 3 ODP`, S({ size: 19, anchor: "middle", weight: 700 }));
  });
  b += text(740, 480, "distribusi 6 core per blok", S({ size: 19, anchor: "middle", weight: 700 }));
  b += box(1010, 230, 170, 110, { fill: M1, r: 16 });
  b += text(1095, 266, "ODP 1:8", { size: 22, weight: 800, anchor: "middle" });
  b += text(1095, 296, "18 ODP", S({ size: 19, anchor: "middle" }));
  b += text(1095, 324, "144 port", S({ size: 19, anchor: "middle" }));

  // Satu jalur penuh, rumah F-20
  b += text(600, 548, "Satu jalur lengkap: rumah terjauh F-20", { size: 26, weight: 800, anchor: "middle" });
  const st = [
    [110, "OLT", ["port PON 5", "+1.5 dBm"], M3],
    [310, "ODC", ["splitter S5 1:4", "output 2"], M1],
    [510, "ODP-F03", ["splitter 1:8", "di tiang blok F"], M1],
    [710, "Roset", ["di dinding", "SC/APC"], "#ffffff"],
    [900, "ONT", ["F-20", "-20.96 dBm"], M3],
  ];
  st.forEach(([x, t, l, f], i) => {
    b += node(x, 580, 160, 130, t, l, f);
    if (i < st.length - 1) b += arrow(x + 82, 645, st[i + 1][0] - 86, 645);
  });
  b += text(210, 750, "feeder 3.2 km", S({ size: 18, anchor: "middle" }));
  b += text(410, 750, "distribusi 0.95 km", S({ size: 18, anchor: "middle" }));
  b += text(610, 750, "drop 100 m", S({ size: 18, anchor: "middle" }));
  b += text(805, 750, "patch cord", S({ size: 18, anchor: "middle" }));
  b += box(1000, 580, 170, 130, { fill: PINK, r: 16 });
  b += text(1085, 618, "1 port PON", { size: 22, weight: 800, anchor: "middle" });
  b += text(1085, 650, "4 x 8 = 32", S({ size: 20, anchor: "middle", mono: true, weight: 700 }));
  b += text(1085, 680, "rumah maksimal", S({ size: 19, anchor: "middle" }));
  b += note(810, "Semua di antara OLT dan ONT pasif: ODC dan ODP tidak butuh listrik.");
  return frame("Topologi FTTH perumahan: OLT 5 port PON, feeder 12 core 3.2 km ke ODC berisi 5 splitter 1:4, kabel distribusi 6 core ke 18 ODP 1:8 di blok A sampai F, dan jalur lengkap rumah F-20 dari OLT, ODC, ODP-F03, roset, sampai ONT", 850, b);
}

// Data dari `node budget.mjs rute.csv` untuk F-20 di 1490 nm, Tx +1.5 dBm.
function waterfall() {
  let b = text(600, 58, "Link budget rumah terjauh F-20 (1490 nm, Tx +1.5 dBm)", { size: 32, weight: 800, anchor: "middle" });
  const y0 = 110, skala = 20, top = 4; // 1 dB = 20 px, sumbu dari +4 sampai -30 dBm
  const Y = (dbm) => y0 + (top - dbm) * skala;
  for (let d = 0; d >= -30; d -= 5) {
    b += line(130, Y(d), 1140, Y(d), { sw: 1, dash: "4 6" }) + text(118, Y(d) + 7, `${d}`, M({ size: 18, anchor: "end" }));
  }
  b += text(40, Y(-13), "dBm", S({ size: 20, weight: 700 }));
  const langkah = [["Tx OLT", 1.5], ["serat 4.25 km", -1.06], ["splitter 1:4", -7.3], ["splitter 1:8", -10.5], ["6 konektor", -3.0], ["6 sambungan", -0.6]];
  let nilai = 0;
  const lebar = 116, jarak = 140, x0 = 160;
  langkah.forEach(([nama, d], i) => {
    const x = x0 + i * jarak;
    const awal = i === 0 ? 0 : nilai, akhir = i === 0 ? d : Math.round((nilai + d) * 100) / 100;
    const [atas, bawah] = [Math.max(awal, akhir), Math.min(awal, akhir)];
    b += box(x, Y(atas), lebar, Math.max(4, (atas - bawah) * skala), { fill: i === 0 ? M3 : PINK, r: 6, sw: 3 });
    b += text(x + lebar / 2, Y(bawah) + 26, i === 0 ? `+${d}` : `${d}`, M({ size: 19, anchor: "middle", weight: 800 }));
    b += text(x + lebar / 2, 860, nama, S({ size: 19, anchor: "middle", weight: 700 }));
    if (i > 0) b += line(x - (jarak - lebar), Y(awal), x, Y(awal), { sw: 2 });
    nilai = akhir;
  });
  const xr = x0 + langkah.length * jarak;
  b += box(xr, Y(0), lebar, (0 - nilai) * skala, { fill: M1, r: 6, sw: 3 });
  b += line(xr - (jarak - lebar), Y(nilai), xr, Y(nilai), { sw: 2 });
  b += text(xr + lebar / 2, Y(nilai) + 26, `${nilai}`, M({ size: 19, anchor: "middle", weight: 800 }));
  b += text(xr + lebar / 2, 860, "Rx ONT", S({ size: 19, anchor: "middle", weight: 800 }));
  b += line(130, Y(-24), 1140, Y(-24), { sw: 4, dash: "12 8" }) + text(140, Y(-24) - 12, "batas aman -24 dBm (sensitivitas + margin 3 dB)", S({ size: 18, weight: 700 }));
  b += line(130, Y(-27), 1140, Y(-27), { sw: 4 }) + text(140, Y(-27) + 26, "sensitivitas ONT B+ -27 dBm", S({ size: 18, weight: 700 }));
  b += note(906, "Rugi total 22.46 dB, Rx -20.96 dBm: margin 6.04 dB ke sensitivitas.");
  b += note(940, "Dengan 1:8 + 1:8 rugi splitter 21 dB, Rx turun ke -24.16 dBm (kritis).");
  return frame("Diagram air terjun link budget rumah F-20 pada 1490 nm: Tx +1.5 dBm dikurangi serat 1.06 dB, splitter 1:4 7.3 dB, splitter 1:8 10.5 dB, konektor 3 dB, sambungan 0.6 dB, Rx -20.96 dBm, di atas batas aman -24 dBm dan sensitivitas -27 dBm", 970, b);
}

mkdirSync("public/studio/rancang-ftth-perumahan", { recursive: true });
for (const [name, draw] of Object.entries({ topologi, "budget-terburuk": waterfall })) {
  writeFileSync(`public/studio/rancang-ftth-perumahan/${name}.svg`, draw());
}
