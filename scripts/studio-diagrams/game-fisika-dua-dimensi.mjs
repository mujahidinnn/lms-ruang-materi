// Diagrams for Studio Proyek "game-fisika-dua-dimensi", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/game-fisika-dua-dimensi.mjs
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
const line = (x1, y1, x2, y2, { sw = 4, stroke = INK, dash } = {}) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const circle = (cx, cy, r, { fill = "#ffffff", sw = 4 } = {}) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"/>`;
const AH = '<marker id="ah" markerWidth="14" markerHeight="14" refX="11" refY="7" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L14 7L0 14z" fill="#0f100d"/></marker>';
const arrow = (x1, y1, x2, y2, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.stroke ?? INK}" stroke-width="${o.sw ?? 5}" stroke-linecap="round"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""} marker-end="url(#ah)"/>`;
const S = (o = {}) => ({ size: 22, weight: 500, ...o });
const badge = (x, y, n) => circle(x, y, 18, { fill: M3, sw: 3 }) + text(x, y + 8, n, { size: 22, weight: 800, anchor: "middle" });

// 1. Wireframe layar game
function wireframe() {
  const X = 40, Y = 90, W = 700, H = 394, k = 700 / 800;   // kanvas 800x450 diskala 0,875
  const px = (x) => X + x * k, py = (y) => Y + y * k;
  let b = text(40, 56, "Tata letak layar Meriam Pantul", { size: 38, weight: 800 });
  b += box(X, Y, W, H, { r: 12 });
  b += `<rect x="${X + 2}" y="${py(410)}" width="${W - 4}" height="${py(450) - py(410) - 2}" fill="${M1}"/>`;
  b += line(X, py(410), X + W, py(410), { sw: 3 });
  // rintangan dan sasaran
  b += `<rect x="${px(380)}" y="${py(260)}" width="${24 * k}" height="${150 * k}" fill="${INK}"/>`;
  for (const [x, y] of [[560, 370], [700, 370], [630, 180]]) b += `<rect x="${px(x)}" y="${py(y)}" width="${40 * k}" height="${40 * k}" fill="${M3}" stroke="${INK}" stroke-width="3"/>`;
  // lintasan titik-titik: sudut 50, daya 600 (parabola sederhana)
  for (let i = 1; i <= 9; i++) {
    const t = i * 0.085, vx = 600 * Math.cos(0.87), vy = -600 * Math.sin(0.87);
    b += `<circle cx="${px(60 + 30 + vx * t)}" cy="${py(390 - 30 + vy * t + 450 * t * t)}" r="4.5" fill="${M3}" stroke="${INK}" stroke-width="1.5"/>`;
  }
  // meriam
  b += `<g transform="translate(${px(60)} ${py(390)}) rotate(-50)"><rect x="0" y="${-9 * k}" width="${50 * k}" height="${18 * k}" fill="${INK}"/></g>`;
  b += `<circle cx="${px(60)}" cy="${py(390)}" r="${18 * k}" fill="${INK}"/>`;
  // kontrol
  const cy = Y + H + 30;
  b += box(X, cy, 220, 64, { fill: M1, r: 12 }) + text(X + 18, cy + 28, "Sudut  45°", S({ weight: 700 })) + line(X + 18, cy + 46, X + 200, cy + 46, { sw: 5 }) + circle(X + 100, cy + 46, 9, { fill: M3, sw: 3 });
  b += box(X + 240, cy, 220, 64, { fill: M1, r: 12 }) + text(X + 258, cy + 28, "Daya  600", S({ weight: 700 })) + line(X + 258, cy + 46, X + 440, cy + 46, { sw: 5 }) + circle(X + 380, cy + 46, 9, { fill: M3, sw: 3 });
  b += box(X + 480, cy, 100, 64, { fill: M3, r: 12 }) + text(X + 530, cy + 40, "Tembak", S({ anchor: "middle", weight: 800 }));
  b += box(X + 590, cy, 110, 64, { fill: "#ffffff", r: 12 }) + text(X + 645, cy + 40, "Ulangi", S({ anchor: "middle", weight: 800 }));
  const cy2 = cy + 84;
  for (const [i, [t, v]] of [["Level", "1"], ["Bola", "5"], ["Skor", "0"], ["Rekor", "0"]].entries())
    b += box(X + i * 178, cy2, 168, 64, { fill: M1, r: 12 }) + text(X + i * 178 + 16, cy2 + 26, t, S({ size: 18 })) + text(X + i * 178 + 16, cy2 + 54, v, { size: 28, weight: 800 });
  // lencana + legenda
  b += badge(px(60) - 40, py(390) - 40, 1) + badge(px(105 + 140), py(150), 2) + badge(px(392), py(240), 3) + badge(px(650), py(150), 4) + badge(X + 640, py(433), 5) + badge(X + 724, cy + 32, 6) + badge(X + 724, cy2 + 32, 7);
  const L = 786;
  b += text(L, 130, "Yang ada di layar", { size: 30, weight: 800 });
  const items = [
    ["Meriam: laras berputar mengikuti sudut", 1],
    ["Prediksi: titik jalur bola bila ditembak", 2],
    ["Rintangan: kotak hitam tempat bola memantul", 3],
    ["Sasaran: kotak matcha, jatuh saat disentuh", 4],
    ["Tanah: bola memantul lalu menggelinding", 5],
    ["Kontrol: slider sudut, daya, dan tombol", 6],
    ["Papan: level, sisa bola, skor, rekor", 7],
  ];
  items.forEach(([s, n], i) => {
    const y = 190 + i * 74;
    b += badge(L + 18, y - 8, n);
    const w = s.split(": ");
    b += text(L + 50, y - 4, w[0], { size: 24, weight: 800 });
    b += text(L + 50, y + 24, w[1], S({ size: 18 }));
  });
  return frame("Wireframe layar game Meriam Pantul: area kanvas dengan meriam, rintangan, sasaran, tanah, lalu kontrol dan papan skor", 700, b);
}

// 2. Dari sudut dan daya ke vektor kecepatan, lalu parabola
function sinCos() {
  let b = text(40, 56, "Tembakan: sudut dan daya menjadi vx dan vy", { size: 38, weight: 800 });
  const ox = 130, oy = 470, len = 400, th = (40 * Math.PI) / 180;
  const ex = ox + len * Math.cos(th), ey = oy - len * Math.sin(th);
  // sumbu
  b += arrow(ox - 60, oy, ox + 520, oy, { sw: 3 }) + text(ox + 520, oy + 34, "x (kanan, positif)", S({ anchor: "end", size: 20 }));
  b += arrow(ox, oy - 360, ox, oy + 70, { sw: 3 }) + text(ox + 14, oy - 340, "y layar: ke bawah bertambah", S({ size: 20 }));
  // segitiga
  b += `<polygon points="${ox},${oy} ${ex},${oy} ${ex},${ey}" fill="${M1}" stroke="none"/>`;
  b += line(ox, oy, ex, oy, { sw: 5 }) + line(ex, oy, ex, ey, { sw: 5, stroke: INK, dash: "10 8" });
  b += arrow(ox, oy, ex, ey, { sw: 7 });
  b += `<path d="M ${ox + 90} ${oy} A 90 90 0 0 0 ${ox + 90 * Math.cos(th)} ${oy - 90 * Math.sin(th)}" fill="none" stroke="${INK}" stroke-width="4"/>`;
  b += text(ox + 106, oy - 18, "θ", { size: 34, weight: 800 });
  b += text(ox + len * 0.55 * Math.cos(th) - 52, oy - len * 0.55 * Math.sin(th) - 14, "v (daya)", { size: 28, weight: 800, anchor: "end" });
  b += text((ox + ex) / 2, oy + 40, "vx = v · cos θ", { size: 28, weight: 800, anchor: "middle" });
  b += text(ex + 18, (oy + ey) / 2 - 2, "vy = −v · sin θ", { size: 28, weight: 800 }) + text(ex + 18, (oy + ey) / 2 + 30, "(naik = y mengecil)", S({ size: 20 }));
  b += circle(ox, oy, 11, { fill: M3 }) + text(ox - 14, oy + 40, "meriam", S({ anchor: "end" }));
  // kanan: parabola
  const px0 = 700, py0 = 470;
  b += text(px0, 112, "Lalu gravitasi menarik ke bawah", { size: 28, weight: 800 });
  b += box(px0, 134, 460, 340, { r: 14 });
  let d = "";
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, x = px0 + 30 + 400 * t, y = py0 - 14 - (4 * 220 * t * (1 - t));
    d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1) + " ";
  }
  b += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="3 12" stroke-linecap="round"/>`;
  for (const t of [0.3, 0.5, 0.7, 0.88]) b += circle(px0 + 30 + 400 * t, py0 - 14 - 880 * t * (1 - t), 11, { fill: M3, sw: 3 });
  b += arrow(px0 + 30, py0 - 14, px0 + 100, py0 - 14 - 100, { sw: 5 }) + text(px0 + 106, py0 - 100, "v awal", S({ size: 20, weight: 800 }));
  b += arrow(px0 + 230, py0 - 14 - 220 + 6, px0 + 230, py0 - 14 - 220 + 70, { sw: 5, stroke: INK }) + text(px0 + 244, py0 - 14 - 220 + 56, "g", { size: 26, weight: 800 });
  b += line(px0 + 30, py0 - 14, px0 + 430, py0 - 14, { sw: 3 });
  b += text(px0 + 230, py0 - 14 - 220 - 26, "puncak: vy = 0", S({ anchor: "middle", size: 20, weight: 700 }));
  // rumus
  b += box(40, 560, 1120, 150, { fill: M1, r: 16 });
  b += text(70, 604, "Per langkah waktu dt:", { size: 24, weight: 800 });
  b += text(70, 642, "vy += GRAVITASI * dt;   x += vx * dt;   y += vy * dt;", { size: 26, weight: 600, mono: true });
  b += text(70, 684, "Jangkauan di tanah datar: v² · sin(2θ) / g, terjauh di 45°.  Contoh v 600, g 900, 45° → 400 px.", S({ size: 22 }));
  return frame("Sudut dan daya tembakan diubah menjadi komponen vx dan vy dengan cos dan sin, lalu gravitasi membengkokkan jalur menjadi parabola", 740, b, AH);
}

// 3. Lingkaran vs kotak: titik terdekat dan normal
function lingkaranKotak() {
  let b = text(40, 56, "Lingkaran vs kotak: cari titik terdekat, lalu ukur jaraknya", { size: 38, weight: 800 });
  const panel = (x0, judul, rumus, draw) => {
    let s = box(x0, 100, 360, 520, { r: 16 });
    s += text(x0 + 180, 146, judul, { size: 26, weight: 800, anchor: "middle" });
    s += draw(x0);
    s += text(x0 + 180, 560, rumus[0], S({ anchor: "middle", size: 21, weight: 700 }));
    s += text(x0 + 180, 592, rumus[1], S({ anchor: "middle", size: 19 }));
    return s;
  };
  // A: sisi
  b += panel(40, "A. Menyentuh sisi", ["titik terdekat: di sisi kotak", "normal lurus, kedalaman = r − d"], (x0) => {
    const kx = x0 + 200, ky = 240, kw = 120, kh = 220, bx = x0 + 150, by = 350, r = 70;
    return `<rect x="${kx}" y="${ky}" width="${kw}" height="${kh}" fill="${M1}" stroke="${INK}" stroke-width="4"/>` +
      circle(bx, by, r, { fill: "#ffffff" }) + circle(bx, by, 6, { fill: INK }) +
      line(bx, by, kx, by, { sw: 4, dash: "8 6" }) + circle(kx, by, 9, { fill: M3, sw: 3 }) +
      arrow(kx, by, kx - 90, by, { sw: 5 }) + text(kx - 46, by - 20, "n", { size: 28, weight: 800, anchor: "middle" }) +
      text(bx + 12, by + 30, "d < r", S({ size: 20, weight: 800 }));
  });
  // B: pojok
  b += panel(420, "B. Dekat pojok", ["titik terdekat: pojok kotak", "normal menyerong, bukan lurus"], (x0) => {
    const kx = x0 + 190, ky = 320, kw = 130, kh = 190, bx = x0 + 120, by = 270, r = 70;
    const dx = bx - kx, dy = by - ky, d = Math.hypot(dx, dy);
    return `<rect x="${kx}" y="${ky}" width="${kw}" height="${kh}" fill="${M1}" stroke="${INK}" stroke-width="4"/>` +
      circle(bx, by, r) + circle(bx, by, 6, { fill: INK }) +
      line(bx, by, kx, ky, { sw: 4, dash: "8 6" }) + circle(kx, ky, 9, { fill: M3, sw: 3 }) +
      arrow(kx, ky, kx + (dx / d) * 80, ky + (dy / d) * 80, { sw: 5 }) + text(kx - 40, ky + 34, "n", { size: 28, weight: 800 }) +
      text(bx - 30, by - 22, "d < r", S({ size: 20, weight: 800 }));
  });
  // C: pusat di dalam
  b += panel(800, "C. Pusat di dalam kotak", ["jarak = 0, jadi pilih sisi terdekat", "min(kiri, kanan, atas, bawah)"], (x0) => {
    const kx = x0 + 110, ky = 230, kw = 210, kh = 230, bx = x0 + 160, by = 340, r = 56;
    return `<rect x="${kx}" y="${ky}" width="${kw}" height="${kh}" fill="${M1}" stroke="${INK}" stroke-width="4"/>` +
      circle(bx, by, r) + circle(bx, by, 6, { fill: INK }) +
      line(bx, by, kx, by, { sw: 4, dash: "8 6" }) + text(kx + (bx - kx) / 2, by - 12, "kiri", S({ anchor: "middle", size: 20 })) +
      arrow(kx, by, kx - 56, by, { sw: 5 }) + text(kx - 28, by - 18, "n", { size: 28, weight: 800, anchor: "middle" }) +
      text(x0 + 215, ky + kh - 24, "sisi kiri paling dekat", S({ anchor: "middle", size: 18 }));
  });
  b += text(600, 668, "Setelah ada tabrakan: geser bola sejauh kedalaman lewat normal, lalu pantulkan kecepatannya.", { size: 24, weight: 600, anchor: "middle" });
  b += text(600, 704, "v ← v − (1 + REST) · (v · n) · n,  hanya kalau v · n < 0 (bola sedang menuju kotak).", { size: 22, weight: 500, anchor: "middle", mono: true });
  return frame("Tiga kasus tabrakan lingkaran dan kotak: menyentuh sisi, dekat pojok, dan pusat bola di dalam kotak", 740, b, AH);
}

mkdirSync("public/studio/game-fisika-dua-dimensi", { recursive: true });
for (const [f, s] of Object.entries({ "tata-letak-layar": wireframe(), "tembakan-sin-cos": sinCos(), "lingkaran-vs-kotak": lingkaranKotak() }))
  writeFileSync(`public/studio/game-fisika-dua-dimensi/${f}.svg`, s);
console.log("ok");
