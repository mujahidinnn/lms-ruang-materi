// Shaped effects: a frame drawn around the face. SVG markup in a 140x140 box
// (viewBox -20 -20 140 140) where the face is the circle at 50,50 radius 50;
// nothing is drawn inside it. A string, so the share card can draw it too.
const INK = "#0f100d";
const turn = (n: number, draw: string) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(i * 360) / n} 50 50)">${draw}</g>`).join("");
const ring = (r: number, color: string, width: number, extra = "") => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${color}" stroke-width="${width}" ${extra}/>`;
const at = (r: number, deg: number) => `${(50 + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)} ${(50 - r * Math.cos((deg * Math.PI) / 180)).toFixed(1)}`;
// One strand of a web: sagging threads between the 12 spokes.
const web = (r: number) => `<path d="M${at(r, 0)}${Array.from({ length: 12 }, (_, i) => `Q${at(r - 4, i * 30 + 15)} ${at(r, i * 30 + 30)}`).join("")}" fill="none"/>`;

export const FRAMES = {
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
