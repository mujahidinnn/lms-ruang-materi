// Diagrams for Studio Proyek "perencana-rute-antarkota", same look as scripts/praktik.mjs.
//   node scripts/studio-diagrams/perencana-rute-antarkota.mjs
import { mkdirSync, writeFileSync } from "node:fs";

const INK = "#0f100d", M1 = "#e3edc8", M3 = "#b5d36f";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const frame = (title, height, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ${height}" width="1200" height="${height}" role="img" aria-labelledby="t" font-family="system-ui, 'Segoe UI', Roboto, sans-serif">
<title id="t">${esc(title)}</title>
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
// Edge label on a white pill so the line never strikes through the number.
const km = (x, y, n) => box(x - 30, y - 18, 60, 36, { r: 10, sw: 3 }) + text(x, y + 9, n, { size: 22, weight: 800, anchor: "middle" });

function daftarTetangga() {
  let H;
  const P = { jakarta: [110, 190], bandung: [150, 480], cirebon: [320, 300], tegal: [500, 190], purwokerto: [470, 480] };
  const NAMA = { jakarta: "Jakarta", bandung: "Bandung", cirebon: "Cirebon", tegal: "Tegal", purwokerto: "Purwokerto" };
  const E = [["jakarta", "bandung", 150], ["jakarta", "cirebon", 250], ["bandung", "cirebon", 130], ["bandung", "purwokerto", 250], ["cirebon", "tegal", 70], ["cirebon", "purwokerto", 140], ["tegal", "purwokerto", 100]];
  let b = text(600, 58, "Peta jalan sebagai daftar tetangga", { size: 40, weight: 800, anchor: "middle" });
  b += text(300, 116, "Graf: kota dan jalan", { size: 26, weight: 800, anchor: "middle" }) + text(885, 116, "Map: id kota ke daftar { ke, km }", { size: 26, weight: 800, anchor: "middle" });
  for (const [a, c, n] of E) b += line(...P[a], ...P[c], { sw: 5 });
  for (const [a, c, n] of E) b += km((P[a][0] + P[c][0]) / 2, (P[a][1] + P[c][1]) / 2, n);
  const DY = { jakarta: -34, tegal: -34, cirebon: -34, bandung: 52, purwokerto: 52 };
  for (const [id, [x, y]] of Object.entries(P)) b += circle(x, y, 22, { fill: M3 }) + text(x, y + DY[id], NAMA[id], { size: 24, weight: 800, anchor: "middle" });
  const adj = {};
  for (const [a, c, n] of E) (adj[a] ??= []).push([c, n]), (adj[c] ??= []).push([a, n]);
  let y = 150;
  for (const id of Object.keys(P)) {
    const chips = []; let x = 790, ln = 0;
    for (const [c, n] of adj[id]) {
      const w = 16 + `${c} ${n}`.length * 11;
      if (x + w > 1150) { x = 790; ln++; }
      chips.push([x, ln, w, `${c} ${n}`]); x += w + 8;
    }
    const h = 28 + (ln + 1) * 50;
    b += box(600, y, 570, h, { fill: id === "cirebon" || id === "tegal" ? M1 : "#ffffff", r: 14 });
    b += text(620, y + h / 2 + 8, id, { size: 24, weight: 800, mono: true });
    for (const [cx, l, w, t] of chips) b += box(cx, y + 16 + l * 50, w, 38, { r: 10, sw: 3 }) + text(cx + w / 2, y + 42 + l * 50, t, { size: 18, weight: 600, anchor: "middle", mono: true });
    y += h + 14;
  }
  b += text(600, y + 30, "Cirebon-Tegal 70 km muncul di baris cirebon dan di baris tegal: jalan dua arah dicatat di kedua ujungnya.", { size: 21, weight: 500, anchor: "middle" });
  b += text(600, y + 68, "Daftar tetangga hemat untuk peta yang jarang: tiap kota hanya menyimpan jalan yang benar-benar ada.", { size: 21, weight: 500, anchor: "middle" });
  H = y + 100;
  return frame("Lima kota dan tujuh jalan di peta, dan padanannya sebagai daftar tetangga di Map JavaScript", H, b);
}

function dijkstraVsBfs() {
  let b = text(600, 58, "Cirebon ke Semarang: dua pertanyaan, dua jawaban", { size: 40, weight: 800, anchor: "middle" });
  const panel = (x, title, sub, nodes, edges, hasil, fill) => {
    let s = box(x, 100, 540, 470, { fill, r: 18 }) + text(x + 270, 150, title, { size: 30, weight: 800, anchor: "middle" }) + text(x + 270, 186, sub, { size: 22, weight: 500, anchor: "middle" });
    for (const [a, c, n] of edges) s += line(...nodes[a].p, ...nodes[c].p, { sw: 7 });
    for (const [a, c, n] of edges) s += km((nodes[a].p[0] + nodes[c].p[0]) / 2, (nodes[a].p[1] + nodes[c].p[1]) / 2 - (edges.length === 1 ? 0 : 0), n);
    for (const k of Object.values(nodes)) s += circle(k.p[0], k.p[1], 24, { fill: M3 }) + text(k.p[0], k.p[1] + 56, k.n, { size: 24, weight: 800, anchor: "middle" });
    return s + hasil.map((h, i) => text(x + 270, 470 + i * 34, h, { size: i ? 24 : 28, weight: i ? 500 : 800, anchor: "middle" })).join("");
  };
  b += panel(40, "BFS: persinggahan paling sedikit", "bobot km tidak dihitung", { c: { p: [120, 330], n: "Cirebon" }, s: { p: [500, 330], n: "Semarang" } }, [["c", "s", 240]], ["Jalan langsung, 240 km", "1 ruas, 0 persinggahan"], M1);
  b += panel(620, "Dijkstra: jarak terpendek", "total km yang dijumlahkan", { c: { p: [710, 360], n: "Cirebon" }, t: { p: [880, 250], n: "Tegal" }, s: { p: [1050, 360], n: "Semarang" } }, [["c", "t", 70], ["t", "s", 160]], ["Lewat Tegal, 70 + 160 = 230 km", "2 ruas, 1 persinggahan"], M1);
  b += text(600, 625, "Jalan langsung lebih singkat dalam jumlah ruas, tapi lebih jauh 10 km.", { size: 26, weight: 800, anchor: "middle" });
  b += text(600, 663, "Pilih algoritma sesuai pertanyaan pemakai, bukan sesuai selera.", { size: 24, weight: 500, anchor: "middle" });
  return frame("Rute Cirebon ke Semarang: BFS memilih jalan langsung 240 km, Dijkstra memilih lewat Tegal 230 km", 700, b);
}

mkdirSync("public/studio/perencana-rute-antarkota", { recursive: true });
for (const [name, draw] of Object.entries({ "graf-dan-daftar-tetangga": daftarTetangga, "dijkstra-vs-bfs": dijkstraVsBfs })) {
  writeFileSync(`public/studio/perencana-rute-antarkota/${name}.svg`, draw());
  console.log(name);
}
