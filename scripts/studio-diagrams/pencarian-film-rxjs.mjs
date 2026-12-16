// Diagrams for Studio Proyek "pencarian-film-rxjs", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/pencarian-film-rxjs.mjs
import { mkdirSync, writeFileSync } from "node:fs";

const INK = "#0f100d", M1 = "#e3edc8", M3 = "#b5d36f";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const AH = '<marker id="ah" markerWidth="14" markerHeight="14" refX="11" refY="7" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L14 7L0 14z" fill="#0f100d"/></marker>';
const frame = (title, height, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ${height}" width="1200" height="${height}" role="img" aria-labelledby="t" font-family="system-ui, 'Segoe UI', Roboto, sans-serif">
<title id="t">${esc(title)}</title>
<defs>${AH}</defs>
<rect width="1200" height="${height}" fill="#ffffff"/>
${body}
</svg>
`;
const text = (x, y, s, { size = 22, weight = 500, anchor = "start", fill = INK, mono = false } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}"${mono ? ' font-family="ui-monospace, Menlo, Consolas, monospace"' : ""}>${esc(s)}</text>`;
const box = (x, y, w, h, { fill = "#ffffff", r = 14, sw = 4 } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"/>`;
const arrow = (d, dash) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"${dash ? ' stroke-dasharray="4 12"' : ""} marker-end="url(#ah)"/>`;
const mid = (x, y, s, o = {}) => text(x, y, s, { anchor: "middle", ...o });
const title = (s) => mid(600, 60, s, { size: 38, weight: 800 });
const node = (x, y, w, h, head, lines = [], fill = "#ffffff") =>
  box(x, y, w, h, { fill }) + mid(x + w / 2, y + 42, head, { size: 26, weight: 800 }) +
  lines.map((l, i) => mid(x + w / 2, y + 78 + i * 30, l, { size: 20 })).join("");

function alur() {
  let b = title("Pipa pencarian: ketikan masuk, keadaan keluar");
  const atas = [["ketikan$", "setiap huruf"], ["map", "trim, huruf kecil"], ["debounceTime", "diam 300 ms"], ["distinctUntilChanged", "buang kata sama"]];
  atas.forEach(([h, s], i) => { b += node(30 + i * 292, 110, 262, 110, h, [s], i ? "#ffffff" : M1); if (i) b += arrow(`M${i * 292 + 4} 165 L${i * 292 + 22} 165`); });
  b = b.replace('font-size="26" font-weight="800" text-anchor="middle" fill="#0f100d">distinct', 'font-size="22" font-weight="800" text-anchor="middle" fill="#0f100d">distinct');
  b += arrow("M1037 222 L1037 262 L600 262 L600 292");
  b += box(30, 300, 1140, 190, { fill: M1, r: 18 }) + text(54, 338, "switchMap: kata baru membatalkan isi kotak ini", { weight: 800 });
  const dalam = [["cari(q)", "HttpClient"], ["retry", "sekali, 500 ms"], ["map", "jadi 'sukses'"], ["catchError", "jadi 'gagal'"], ["startWith", "'memuat' duluan"]];
  dalam.forEach(([h, s], i) => { b += node(54 + i * 220, 360, 200, 108, h, [s]); if (i) b += arrow(`M${i * 220 + 36} 414 L${i * 220 + 50} 414`); });
  b += arrow("M600 492 L600 532");
  b += node(440, 540, 320, 108, "Keadaan", ["toSignal, lalu template"], M3);
  return frame("Alur operator RxJS dari ketikan sampai tampilan", 680, b);
}

function balapan() {
  let b = title("Balapan jawaban: ketik se, lalu senja");
  const garis = (y, nama) => text(40, y - 62, nama, { size: 26, weight: 800 }) + arrow(`M60 ${y} L1140 ${y}`);
  const bar = (x, y, w, label, fill, batal) =>
    box(x, y - 44, w, 36, { fill, sw: 3, r: 8 }) + mid(x + w / 2, y - 19, label, { size: 18, weight: 700 }) + (batal ? mid(x + w + 16, y - 16, "✕", { size: 30, weight: 800 }) : "");
  b += garis(230, "Tanpa switchMap (mergeMap)");
  b += bar(120, 230, 800, "minta se (lambat)", "#ffffff") + bar(420, 280, 260, "minta senja (cepat)", M1);
  b += mid(680, 320, "senja tampil", { size: 20 }) + mid(920, 262, "se datang terakhir", { size: 20 });
  b += text(40, 366, "Layar akhir: hasil \"se\", padahal kotak berisi \"senja\".", { weight: 800 });
  b += garis(500, "Dengan switchMap");
  b += bar(120, 500, 300, "minta se", "#ffffff", true) + bar(420, 550, 260, "minta senja", M3);
  b += mid(680, 590, "senja tampil, dan tetap", { size: 20 });
  b += text(40, 640, "Permintaan se dibatalkan saat senja dikirim.", { weight: 800 });
  return frame("Perbandingan urutan jawaban tanpa dan dengan switchMap", 670, b);
}

const out = new URL("../../public/studio/pencarian-film-rxjs/", import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL("alur-operator.svg", out), alur());
writeFileSync(new URL("balapan.svg", out), balapan());
