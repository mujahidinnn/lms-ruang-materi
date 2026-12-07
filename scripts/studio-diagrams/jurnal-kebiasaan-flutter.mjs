// Diagrams for Studio Proyek "jurnal-kebiasaan-flutter", embedded as ![ket](/studio/jurnal-kebiasaan-flutter/<nama>.svg).
// Helpers copied from scripts/praktik.mjs (importing it would redraw public/praktik).
//   node scripts/studio-diagrams/jurnal-kebiasaan-flutter.mjs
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
const line = (x1, y1, x2, y2, { sw = 4, stroke = INK, dash } = {}) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const AH = '<marker id="ah" markerWidth="14" markerHeight="14" refX="11" refY="7" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L14 7L0 14z" fill="#0f100d"/></marker>';
const arrow = (x1, y1, x2, y2, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="5" stroke-linecap="round"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""} marker-end="url(#ah)"/>`;
const S = (o = {}) => ({ size: 22, weight: 500, ...o });
const note = (y, s, w = 500) => text(600, y, s, { size: 24, anchor: "middle", weight: w });
const PINK = "#f4b6c2";
const mono = (x, y, s, o = {}) => text(x, y, s, { size: 19, weight: 600, mono: true, ...o });


const API = "#cfe3a0";

// Two screens with fake data.
function duaLayar() {
  let b = text(600, 58, "Dua layar Jurnal Kebiasaan", { size: 40, weight: 800, anchor: "middle" });
  const W = 420, H = 640, Y = 120;
  const phone = (x, judul) => text(x + W / 2, 104, judul, S({ size: 22, weight: 800, anchor: "middle" })) + box(x, Y, W, H, { r: 36 }) + `<rect x="${x + 170}" y="${Y + 14}" width="80" height="10" rx="5" fill="${INK}" opacity="0.25"/>`;
  const dot = (cx, cy, on) => `<circle cx="${cx}" cy="${cy}" r="9" fill="${on ? M3 : "#e6e7e1"}" stroke="${INK}" stroke-width="${on ? 2.5 : 1.5}"/>`;
  // Hari ini
  let x = 80, p = x + 24;
  b += phone(x, "Layar Hari ini");
  b += text(p, Y + 66, "Senin, 7 Desember", { size: 24, weight: 800 }) + text(p, Y + 94, "2 dari 3 selesai", S({ size: 17 }));
  b += `<rect x="${p}" y="${Y + 106}" width="${W - 48}" height="10" rx="5" fill="${M1}"/><rect x="${p}" y="${Y + 106}" width="${(W - 48) * 2 / 3}" height="10" rx="5" fill="${M3}" stroke="${INK}" stroke-width="2"/>`;
  [["Minum air 8 gelas", 4, [1,1,0,1,1,1,1]], ["Baca 10 halaman", 2, [0,0,1,0,0,1,1]], ["Jalan kaki 20 menit", 0, [1,1,1,0,0,0,0]]].forEach(([n, s, w], i) => {
    const y = Y + 136 + i * 140;
    b += box(p, y, W - 48, 134, { r: 16, sw: 3, fill: i === 2 ? "#ffffff" : M1 });
    b += `<circle cx="${p + 36}" cy="${y + 44}" r="22" fill="${i === 2 ? "#ffffff" : M3}" stroke="${INK}" stroke-width="3"/>` + (i === 2 ? "" : text(p + 36, y + 53, "✓", { size: 26, weight: 800, anchor: "middle" }));
    b += text(p + 76, y + 40, n, { size: 20, weight: 800 }) + text(p + 76, y + 68, "Streak " + s + " hari", S({ size: 16 }));
    w.forEach((on, k) => { b += dot(p + 86 + k * 34, y + 104, on); });
  });
  b += box(x + W - 240, Y + H - 66, 216, 48, { fill: M3, r: 24 }) + text(x + W - 132, Y + H - 34, "+ Kebiasaan baru", { size: 17, weight: 800, anchor: "middle" });
  // Detail
  x = 700; p = x + 24;
  b += phone(x, "Layar Detail");
  b += text(p, Y + 62, "‹  Minum air 8 gelas", { size: 22, weight: 800 });
  [["4", "Streak sekarang"], ["5", "Terpanjang"], ["12", "Total hari"]].forEach(([n, l], i) => {
    const cx = p + 66 + i * 134;
    b += text(cx, Y + 130, n, { size: 38, weight: 800, anchor: "middle" }) + text(cx, Y + 156, l, S({ size: 14, anchor: "middle" }));
  });
  b += text(p, Y + 206, "5 pekan terakhir", { size: 18, weight: 800 });
  "SSRKJSM".split("").forEach((h, c) => { b += text(p + 24 + c * 52, Y + 236, h, S({ size: 14, anchor: "middle" })); });
  const on = new Set([1,2,4,5,8,9,10,11,15,16,19,20,21,22,23,26,27,28,29,30,31,32]);
  for (let i = 0; i < 35; i++) {
    const cx = p + 24 + (i % 7) * 52, cy = Y + 268 + Math.floor(i / 7) * 52;
    const future = i >= 32;
    b += `<rect x="${cx - 21}" y="${cy - 21}" width="42" height="42" rx="9" fill="${future ? "#ffffff" : on.has(i) ? M3 : "#e6e7e1"}" stroke="${i === 31 ? INK : future ? "#c9cbc3" : "none"}" stroke-width="${i === 31 ? 4 : 1.5}"${future ? ' stroke-dasharray="4 4"' : ""}/>`;
    b += text(cx, cy + 6, String((i % 30) + 1), S({ size: 14, anchor: "middle", fill: future ? "#9a9d92" : INK }));
  }
  b += text(p, Y + 560, "Ketuk kotak untuk mengoreksi hari lalu.", S({ size: 15 })) + text(p, Y + 590, "Bingkai tebal = hari ini. Putus-putus = belum datang.", S({ size: 15 }));
  b += note(800, "Semua angka adalah data contoh. Streak dan strip dihitung dari tanggal yang dicentang.");
  return frame("Rancangan dua layar: Hari ini dengan progres, kartu kebiasaan, streak, dan strip tujuh hari; Detail dengan tiga angka dan kalender lima pekan", 840, b, AH);
}

// Streak timeline: three scenarios.
function streakGarisWaktu() {
  let b = text(600, 58, "Kapan streak masih hidup?", { size: 40, weight: 800, anchor: "middle" });
  const days = ["Kam 3", "Jum 4", "Sab 5", "Min 6", "Sen 7"];
  const rows = [
    ["A. Hari ini sudah dicentang", [0, 1, 1, 1, 1], "Streak 4", M3],
    ["B. Hari ini belum, kemarin sudah", [0, 1, 1, 1, 0], "Streak 3 (masih hidup)", M1],
    ["C. Kemarin bolong", [1, 1, 1, 0, 0], "Streak 0 (putus)", PINK],
  ];
  days.forEach((d, i) => { b += text(560 + i * 120, 130, d, S({ size: 18, anchor: "middle", weight: 700 })); });
  b += text(560 + 4 * 120, 108, "hari ini", { size: 17, weight: 800, anchor: "middle" });
  rows.forEach(([judul, on, hasil, warna], r) => {
    const y = 160 + r * 150;
    b += text(40, y + 52, judul, { size: 20, weight: 800 }).replace("<text", "<text");
    on.forEach((v, i) => {
      const cx = 560 + i * 120;
      b += box(cx - 44, y + 8, 88, 70, { r: 14, sw: i === 4 ? 5 : 3, fill: v ? M3 : "#ffffff", dash: v ? undefined : "8 6" });
      b += text(cx, y + 54, v ? "✓" : "–", { size: 30, weight: 800, anchor: "middle" });
    });
    b += box(40, y + 92, 1120, 36, { r: 18, sw: 3, fill: warna }) + text(600, y + 117, hasil, { size: 19, weight: 800, anchor: "middle" });
  });
  b += note(640, "Hitung mundur dari hari ini; kalau belum dicentang, mulai dari kemarin.", 600);
  return frame("Tiga skenario streak: hari ini sudah dicentang, hari ini belum tetapi kemarin sudah, dan kemarin bolong sehingga streak putus", 690, b, AH);
}

// Tap -> toggle -> JSON -> rebuild.
function alurCentang() {
  let b = text(600, 58, "Satu ketukan centang", { size: 40, weight: 800, anchor: "middle" });
  const n = (x, y, w, h, t, sub, f = "#ffffff") => box(x, y, w, h, { fill: f, r: 18 }) + text(x + w / 2, y + 40, t, { size: 21, weight: 800, anchor: "middle" }) + sub.map((l, i) => mono(x + w / 2, y + 72 + i * 26, l, { anchor: "middle", size: 16 })).join("");
  b += n(40, 110, 330, 130, "HabitTile", ["onPressed:", "context.read<HabitStore>()", ".toggle(habit.id)"]);
  b += n(440, 110, 330, 130, "HabitStore.toggle", ["tolak hari masa depan", "tambah/hapus '2026-12-07'", "di Set done"], M1);
  b += arrow(372, 175, 434, 175);
  b += n(840, 110, 320, 130, "_simpan()", ["jsonEncode(semua habit)", "prefs.setString(", "'habits.v1', ...)"], M3);
  b += arrow(772, 175, 834, 175);
  b += box(840, 320, 320, 100, { r: 18, dash: "10 8", sw: 3 }) + text(1000, 358, "SharedPreferences", { size: 20, weight: 800, anchor: "middle" }) + text(1000, 388, "tersimpan di HP", S({ size: 17, anchor: "middle" }));
  b += arrow(1000, 242, 1000, 314);
  b += n(440, 320, 330, 130, "notifyListeners()", ["memberi tahu semua", "widget yang memakai", "context.watch"], M1);
  b += `<path d="M900 244 C 900 292, 640 270, 625 314" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" marker-end="url(#ah)"/>`;
  b += n(40, 320, 330, 130, "HomeScreen, HabitTile", ["digambar ulang:", "centang, streak, progres", "dan strip tujuh hari"]);
  b += arrow(434, 385, 376, 385);
  b += n(40, 510, 1120, 90, "DetailScreen yang sedang terbuka juga ikut berubah, karena membaca store yang sama", [], "#ffffff");
  b += note(650, "Satu pintu perubahan: ubah data, simpan, beri tahu. Layar tidak pernah menyimpan salinan sendiri.");
  return frame("Alur centang: tombol memanggil toggle di HabitStore, store menyimpan JSON ke SharedPreferences lalu notifyListeners, dan layar yang watch digambar ulang", 690, b, AH);
}

const DIAGRAMS = { "dua-layar": duaLayar, "streak-garis-waktu": streakGarisWaktu, "alur-centang": alurCentang };
mkdirSync("public/studio/jurnal-kebiasaan-flutter", { recursive: true });
for (const [name, draw] of Object.entries(DIAGRAMS)) {
  writeFileSync(`public/studio/jurnal-kebiasaan-flutter/${name}.svg`, draw());
  console.log(name);
}
