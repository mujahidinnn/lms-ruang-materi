// Shaped effects: a frame drawn around the face. SVG markup in a 140x140 box
// (viewBox -20 -20 140 140) where the face is the circle at 50,50 radius 50;
// nothing is drawn inside it. A string, so the share card can draw it too.
const INK = "#0f100d";
const turn = (n: number, draw: string) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(i * 360) / n} 50 50)">${draw}</g>`).join("");
const ring = (r: number, color: string, width: number, extra = "") => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${color}" stroke-width="${width}" ${extra}/>`;
const at = (r: number, deg: number) => `${(50 + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)} ${(50 - r * Math.cos((deg * Math.PI) / 180)).toFixed(1)}`;
// One strand of a web: sagging threads between the 12 spokes.
const web = (r: number) => `<path d="M${at(r, 0)}${Array.from({ length: 12 }, (_, i) => `Q${at(r - 4, i * 30 + 15)} ${at(r, i * 30 + 30)}`).join("")}" fill="none"/>`;

// A flame on the rim at "deg" (180 is the bottom). Drawn at the top and turned
// into place, so it stretches outward and never into the face; the tip leans
// toward the sky, the more the further the flame is from the bottom.
function flame(deg: number, len: number, wide: number, color: string, delay: number) {
  const side = Math.sign(180 - (((deg % 360) + 360) % 360));
  const lean = -side * (6 + Math.abs(180 - deg) / 9);
  return `<g transform="rotate(${deg} 50 50)"><path class="fx-flame" style="transform-origin:50px 0px;animation-delay:${delay}s" d="M${at(50, -wide)}C${at(50 + len * 0.55, -wide)} ${at(50 + len * 0.45, lean * 0.2)} ${at(50 + len, lean)}C${at(50 + len * 0.6, lean * 0.4 + 3)} ${at(50 + len * 0.5, wide + 2)} ${at(50, wide)}A50 50 0 0 0 ${at(50, -wide)}Z" fill="${color}"/></g>`;
}
const FIRE_AT = [180, 158, 202, 135, 225, 112, 248, 90, 270, 68, 292];
const fire =
  ring(53, "#ff5a1f", 7) +
  FIRE_AT.map((d, i) => flame(d, 20 - Math.abs(d - 180) / 20, 14, "#ef3b17", -i * 0.13)).join("") +
  FIRE_AT.map((d, i) => flame(d + 11, 14 - Math.abs(d - 180) / 24, 11, "#ff8a1f", -i * 0.21)).join("") +
  FIRE_AT.slice(0, 7).map((d, i) => flame(d - 3, 9, 8, "#ffd23f", -i * 0.17)).join("") +
  ring(51, "#ffd23f", 2) +
  [[-6, 30, 2], [108, 40, 1.6], [4, 6, 1.4], [96, 12, 2.2], [114, 74, 1.4]].map(([x, y, r], i) => `<circle class="fx-ember" style="animation-delay:${-i * 0.45}s" cx="${x}" cy="${y}" r="${r}" fill="#ffb020"/>`).join("");

const spark = (x: number, y: number, r: number, color: string, delay: number) =>
  `<path class="fx-star" style="transform-origin:${x}px ${y}px;animation-delay:${delay}s" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${color}"/>`;
const arc = (r: number, from: number, to: number, color: string, width: number) => `<path d="M${at(r, from)}A${r} ${r} 0 0 1 ${at(r, to)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
const galaxy =
  ring(57, "#241353", 14) + ring(65, "#7b5cff", 2.5, `opacity="0.35"`) +
  `<g class="fx-swirl">${arc(55, 0, 110, "#7b5cff", 5)}${arc(55, 180, 290, "#d667e8", 5)}${arc(61, 60, 140, "#5ce1ff", 2.5)}${arc(61, 240, 320, "#ff9ad5", 2.5)}</g>` +
  ring(50.8, "#c9b8ff", 1.4) +
  [[-8, 20, 6, "#ffffff"], [104, 8, 8, "#ffe9a8"], [112, 82, 5, "#ffffff"], [6, 100, 7, "#a8ecff"], [50, -13, 4, "#ffffff"], [-14, 66, 4, "#ffc7ea"]].map(([x, y, r, c], i) => spark(x as number, y as number, r as number, c as string, -i * 0.4)).join("") +
  `<g class="fx-orbit"><g transform="translate(50 -9)"><circle r="7.5" fill="#ffb454" stroke="${INK}" stroke-width="1.2"/><path d="M-5-2Q0 1 6-1" stroke="#e8804a" stroke-width="2" fill="none"/><ellipse rx="13" ry="3.6" fill="none" stroke="#fff1cf" stroke-width="1.8" transform="rotate(-18)"/></g></g>` +
  `<g class="fx-moon"><circle cx="50" cy="113" r="3.5" fill="#dfe6ff" stroke="${INK}" stroke-width="0.8"/></g>`;

// A wavy band from the face's edge out to a rippling crest.
const wave = (r: number, amp: number, crests: number, color: string) =>
  `<path fill-rule="evenodd" fill="${color}" d="M${Array.from({ length: 121 }, (_, i) => at(r + amp * Math.sin((i * crests * Math.PI) / 60), i * 3)).join("L")}ZM50 0A50 50 0 1 0 50 100A50 50 0 1 0 50 0Z"/>`;
const ocean =
  `<g class="fx-swirl">${wave(62, 5, 9, "#1d4ed8")}</g>` +
  `<g class="fx-moon">${wave(58, 4, 11, "#38a8f5")}</g>` +
  `<g class="fx-orbit">${wave(54, 2.5, 8, "#a8e6ff")}</g>` +
  ring(50.8, "#ffffff", 1.6) +
  [[-9, 34, 3], [108, 24, 2.4], [112, 66, 3.2], [-4, 78, 2], [30, -10, 2.2]].map(([x, y, r], i) => `<circle class="fx-ember" style="animation-delay:${-i * 0.36}s" cx="${x}" cy="${y}" r="${r}" fill="#bfefff" stroke="#1d4ed8" stroke-width="0.8"/>`).join("") +
  spark(96, -2, 6, "#ffffff", 0) + spark(4, 104, 5, "#ffffff", -1.2);

export const FRAMES = {
  ombak: ocean,
  fire,
  orbit: galaxy,
  // A tyre with treads and hub bolts.
  roda: ring(57, "#44463d", 12) + ring(63, "#b9bbae", 1.5) + turn(24, `<rect x="48" y="-17" width="4" height="7" rx="1" fill="#8a8c80"/>`) + ring(52.5, "#c9ccd1", 3) + turn(8, `<circle cx="50" cy="-7" r="2.2" fill="#f4f4ee"/>`),
  // A wooden ship's helm: eight turned handles.
  kemudi: turn(8, `<path d="M47 -3h6l-1.500-7q4-3 3-7q-4.500-4-9 0q-1 4 3 7z" fill="#b7793f" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`) + ring(56, INK, 11) + ring(56, "#b7793f", 8) + ring(56, "#e0aa6c", 1.5) + turn(8, `<circle cx="50" cy="-6" r="2" fill="#f5c945"/>`),
  jaring: `<g stroke="#eef1f6" stroke-width="1.2" stroke-linecap="round">${turn(12, `<path d="M50 0V-19"/>`)}${web(53)}${web(60)}${web(68)}</g><g transform="translate(98 6)"><path d="M0-14V-3M-6-4L0 0L6-4M-7 2H7M-6 8L0 3L6 8" stroke="${INK}" stroke-width="1.6" fill="none"/><circle r="4.200" fill="${INK}"/><circle cy="1" r="1.400" fill="#ff3d2e"/></g>`,
  gerigi: turn(14, `<path d="M45 -6l2-10h6l2 10z" fill="#9aa3ad" stroke="${INK}" stroke-width="1.200" stroke-linejoin="round"/>`) + ring(55, "#9aa3ad", 9) + ring(59.500, INK, 1.200) + ring(51, INK, 1.500),
  pelampung: ring(58, "#ffffff", 13) + ring(58, "#ef4b3c", 13, `stroke-dasharray="45.550 45.550" stroke-dashoffset="22.780"`) + ring(64.500, INK, 1.500) + ring(51.500, INK, 1.500) + ring(68, "#d9b98a", 1.800, `stroke-dasharray="9 4"`),
  kompas: ring(58, "#123c4a", 12) + ring(64, "#f5c945", 2) + ring(52, "#f5c945", 1.500) + turn(32, `<path d="M50 -11v3" stroke="#bfeee0" stroke-width="1"/>`) + turn(4, `<path d="M50 -19l5 11-5 4-5-4z" fill="#f5c945" stroke="${INK}" stroke-width="1"/>`) + `<path d="M50 -19l5 11-5 4-5-4z" fill="#ef4b3c" stroke="${INK}" stroke-width="1"/>`,
};
export type Frame = keyof typeof FRAMES;
export const frameOf = (motion: string): string | undefined => FRAMES[motion as Frame];
export const frameSvg = (inner: string, size: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 140 140" width="${size}" height="${size}">${inner}</svg>`;
