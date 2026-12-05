// Assets for content/studio/pelacak-pengeluaran-dart.json.
//   node scripts/studio-diagrams/pelacak-pengeluaran-dart.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const OUT = "public/studio/pelacak-pengeluaran-dart";
const INK = "#0f100d", M1 = "#e3edc8", M3 = "#b5d36f";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Same look as scripts/praktik.mjs (copied: importing it would redraw praktik).
const frame = (title, height, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ${height}" width="1200" height="${height}" role="img" aria-labelledby="t" font-family="system-ui, 'Segoe UI', Roboto, sans-serif">
<title id="t">${esc(title)}</title>
<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${INK}"/></marker></defs>
<rect width="1200" height="${height}" fill="#ffffff"/>
${body}
</svg>
`;
const text = (x, y, s, { size = 28, weight = 600, anchor = "middle", mono = false, fill = INK } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}" xml:space="preserve"${mono ? ' font-family="ui-monospace, Menlo, Consolas, monospace"' : ""}>${esc(s)}</text>`;
const box = (x, y, w, h, fill = "#ffffff") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${fill}" stroke="${INK}" stroke-width="4"/>`;
const arrow = (x1, y1, x2, y2, both = false) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="4" marker-end="url(#a)"${both ? ' marker-start="url(#a)"' : ""}/>`;
const card = (x, y, w, h, title, lines, fill) =>
  box(x, y, w, h, fill) + text(x + w / 2, y + 48, title, { size: 26, weight: 800, mono: true }) +
  lines.map((l, i) => text(x + w / 2, y + 92 + i * 32, l, { size: 22, weight: 500 })).join("");

const alur = frame("Alur satu perintah catat", 520,
  text(600, 52, "catat tambah 15000 makan", { size: 32, weight: 800, mono: true }) + arrow(180, 76, 180, 118) +
  card(30, 125, 300, 170, "bin/catat.dart", ["pilih lokasi berkas,", "teruskan argumen"]) +
  card(450, 125, 300, 170, "lib/catat.dart", ["cocokkan perintah,", "tampilkan hasil"], M1) +
  card(870, 125, 300, 170, "penyimpanan.dart", ["baca() dan tulis()"]) +
  arrow(334, 210, 444, 210) + arrow(754, 210, 864, 210, true) +
  card(450, 350, 300, 140, "pengeluaran.dart", ["bentuk data, rupiah"]) +
  card(30, 350, 300, 140, "ringkasan.dart", ["total per kategori"]) +
  card(870, 350, 300, 140, ".catat.json", ["data di komputermu"], M3) +
  arrow(600, 299, 600, 344) + arrow(460, 299, 300, 344) + arrow(1020, 299, 1020, 344, true));

const os = [["ubuntu-latest", "catat-linux-x64"], ["windows-latest", "catat-windows-x64.exe"], ["macos-latest", "catat-macos-arm64"]];
const rilis = frame("Alur rilis dari tag ke GitHub Releases", 520,
  card(30, 190, 250, 140, "git push tag", ["v1.0.0"], M1) +
  os.map(([m, f], i) => {
    const y = 30 + i * 165;
    return card(390, y, 380, 130, m, ["analyze, test, compile", f]) + arrow(284, 260, 384, y + 65) + arrow(774, y + 65, 884, 260);
  }).join("") +
  card(890, 160, 280, 200, "Releases", ["3 program", "+ SHA256SUMS", "siap diunduh"], M3));

// Real output of the verified build, fake demo data.
const term = `$ catat tambah 15000 makan "nasi goreng"
Tersimpan #1: Rp15.000
$ catat tambah 5000 transport angkot
Tersimpan #2: Rp5.000
$ catat tambah 24000 buku "buku tulis"
Tersimpan #3: Rp24.000
$ catat daftar
#1   2026-12-05  makan           Rp15.000  nasi goreng
#2   2026-12-05  transport        Rp5.000  angkot
#3   2026-12-05  buku            Rp24.000  buku tulis
$ catat ringkas
buku            Rp24.000   55%
makan           Rp15.000   34%
transport        Rp5.000   11%
TOTAL           Rp44.000`.split("\n");
const h = 80 + term.length * 40;
const hasil = frame("Keluaran aplikasi catat di terminal", h,
  `<rect width="1200" height="${h}" fill="${INK}"/>` +
  term.map((l, i) => text(48, 66 + i * 40, l, { size: 27, weight: l.startsWith("$") ? 800 : 500, anchor: "start", mono: true, fill: l.startsWith("$") ? M3 : "#ffffff" })).join(""));

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/alur-perintah.svg`, alur);
writeFileSync(`${OUT}/alur-rilis.svg`, rilis);
await sharp(Buffer.from(hasil)).webp({ quality: 90 }).toFile(`${OUT}/hasil-terminal.webp`);
