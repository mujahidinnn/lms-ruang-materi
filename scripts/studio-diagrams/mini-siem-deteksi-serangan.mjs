// Diagrams for Studio Proyek "mini-siem-deteksi-serangan", embedded as ![ket](/studio/mini-siem-deteksi-serangan/<nama>.svg).
// Helpers copied from scripts/praktik.mjs (importing it would redraw public/praktik).
//   node scripts/studio-diagrams/mini-siem-deteksi-serangan.mjs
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
const box = (x, y, w, h, { fill = "#ffffff", r = 14, sw = 4, dash } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const circle = (cx, cy, r, { fill = "#ffffff", sw = 4 } = {}) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"/>`;
const AH = '<marker id="ah" markerWidth="14" markerHeight="14" refX="11" refY="7" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L14 7L0 14z" fill="#0f100d"/></marker>';
const arrow = (x1, y1, x2, y2, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="5" stroke-linecap="round"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""} marker-end="url(#ah)"/>`;
const S = (o = {}) => ({ size: 22, weight: 500, ...o });
const note = (y, s, w = 500) => text(600, y, s, { size: 24, anchor: "middle", weight: w });
const path = (pts) => `<path d="M${pts.map((p) => p.join(" ")).join(" L")}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" marker-end="url(#ah)"/>`;
const node = (x, y, w, t1, t2, o = {}) => box(x, y, w, 100, { r: 16, ...o }) + text(x + w / 2, y + 43, t1, { size: 24, weight: 800, anchor: "middle", mono: o.mono }) + text(x + w / 2, y + 76, t2, S({ size: 19, anchor: "middle" }));
const head = (s) => text(600, 52, s, { size: 36, weight: 800, anchor: "middle" });

function arsitektur() {
  let b = head("Dari baris log sampai laporan insiden");
  b += node(40, 110, 260, "auth.log", "sshd, cap waktu ISO", { mono: true });
  b += node(40, 270, 260, "access.log", "nginx combined", { mono: true });
  b += node(380, 190, 260, "parser.py", "satu bentuk Event", { fill: M1, mono: true });
  b += node(720, 190, 440, "SQLite: tabel event", "kolom seragam + baris mentah");
  b += path([[302, 160], [340, 160], [340, 225], [372, 225]]) + path([[302, 320], [340, 320], [340, 255], [372, 255]]) + arrow(642, 240, 712, 240);
  b += node(720, 390, 440, "aturan.py: 4 aturan", "ambang + teknik ATT&CK", { fill: M1 });
  b += node(720, 590, 440, "SQLite: tabel alert", "severity, IP, id event bukti");
  b += arrow(940, 292, 940, 382) + arrow(940, 492, 940, 582);
  b += node(380, 520, 260, "dashboard", "serve / ekspor", { fill: M3 });
  b += node(380, 660, 260, "insiden.md", "diisi analis", { fill: M3 });
  b += path([[718, 640], [680, 640], [680, 570], [648, 570]]) + path([[718, 640], [680, 640], [680, 710], [648, 710]]);
  b += box(40, 520, 260, 240, { r: 16, sw: 3, dash: "10 8" });
  b += ["Semua isi log", "dianggap tidak", "tepercaya:", "SQL pakai ?,", "HTML di-escape."].map((s, i) => text(60, 562 + i * 42, s, S({ size: 22, weight: i < 3 ? 800 : 500 }))).join("");
  return frame("Alur Mini SIEM: dua berkas log diurai parser menjadi event di SQLite, aturan menghasilkan alert, alert tampil di dashboard dan laporan insiden", 800, b, AH);
}

function bruteVsSpray() {
  let b = head("Brute force dan password spraying");
  const akun = ["admin", "root", "git", "sari", "budi", "backup"];
  const panel = (x, judul, sub, hits, catatan) => {
    let s = box(x, 90, 550, 560, { r: 20, sw: 3 });
    s += text(x + 275, 138, judul, { size: 30, weight: 800, anchor: "middle" }) + text(x + 275, 172, sub, S({ anchor: "middle", size: 20 }));
    s += box(x + 24, 340, 150, 80, { fill: M1 }) + text(x + 99, 389, "1 IP", { size: 26, weight: 800, anchor: "middle" });
    akun.forEach((u, i) => {
      const y = 205 + i * 62, n = hits[i];
      s += box(x + 360, y, 160, 48, { r: 10, sw: 3, fill: n ? M3 : "#ffffff" }) + text(x + 440, y + 32, u, { size: 21, anchor: "middle", mono: true });
      if (n) s += `<line x1="${x + 176}" y1="380" x2="${x + 350}" y2="${y + 24}" stroke="${INK}" stroke-width="${n > 1 ? 12 : 3}" marker-end="${n > 1 ? "" : "url(#ah)"}"/>`;
      if (n > 1) s += text(x + 230, 490, `${n} tebakan`, { size: 22, weight: 800, anchor: "middle" });
    });
    return s + text(x + 275, 622, catatan, { size: 21, weight: 700, anchor: "middle" });
  };
  b += panel(35, "Brute force", "banyak password, satu akun", [0, 0, 0, 0, 40, 0], "Hitung kegagalan per IP + akun");
  b += panel(615, "Password spraying", "satu password, banyak akun", [1, 1, 1, 1, 1, 1], "Hitung akun berbeda per IP");
  b += note(700, "Spraying membuat tiap akun hanya gagal sekali, jadi penguncian akun tidak terpicu.");
  return frame("Perbandingan brute force yang menumpuk tebakan ke satu akun dengan password spraying yang menyebar satu tebakan ke banyak akun", 730, b, AH);
}

function jendela() {
  let b = head("Episode dan jendela geser");
  const y = 250;
  b += arrow(40, y, 1165, y) + text(1160, y + 40, "waktu", S({ anchor: "end", size: 20 }));
  const a = Array.from({ length: 14 }, (_, i) => 90 + i * 32), c = [900, 990, 1080];
  for (const x of [...a, ...c]) b += circle(x, y, 11, { fill: M3, sw: 3 });
  b += box(120, 195, 270, 110, { fill: "none", sw: 5 }) + text(255, 178, "jendela geser 5 menit", { size: 21, weight: 800, anchor: "middle" });
  b += arrow(396, 215, 470, 215);
  const kurung = (x1, x2, s1, s2) => `<path d="M${x1} 335 v20 H${x2} v-20" fill="none" stroke="${INK}" stroke-width="4"/>` + text((x1 + x2) / 2, 392, s1, { size: 24, weight: 800, anchor: "middle" }) + text((x1 + x2) / 2, 424, s2, S({ size: 20, anchor: "middle" }));
  b += kurung(80, 516, "Episode 1", "puncak melewati ambang: 1 alert") + kurung(885, 1095, "Episode 2", "hanya 3 kejadian: diam");
  b += `<path d="M530 130 v-14 H885 v14" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="10 8"/>` + text(708, 100, "jeda > jendela: episode baru", { size: 21, weight: 700, anchor: "middle" });
  b += box(150, 470, 900, 110, { fill: M1, r: 16, sw: 3 });
  b += text(600, 515, "Kotak jam tetap bisa membelah serangan di perbatasannya.", { size: 22, weight: 700, anchor: "middle" });
  b += text(600, 552, "Jendela geser selalu menemukan rentang yang paling padat.", { size: 22, weight: 700, anchor: "middle" });
  return frame("Kejadian pada garis waktu dikelompokkan menjadi dua episode; jendela geser lima menit mencari rentang terpadat di tiap episode", 610, b, AH);
}

const dir = new URL("../../public/studio/mini-siem-deteksi-serangan/", import.meta.url);
mkdirSync(dir, { recursive: true });
for (const [nama, fn] of Object.entries({ arsitektur, "brute-vs-spray": bruteVsSpray, "jendela-geser": jendela }))
  writeFileSync(new URL(`${nama}.svg`, dir), fn());
