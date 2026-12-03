// Head decorations and clothing add-ons for the Peeps builder, drawn in the
// 900x900 box of lib/rakit-svg.ts. The head top is about (485, 130), the
// hairline y 210, the eyes y 360 and the collar (505, 660).
const INK = "#0f100d";
const [GOLD, RED, BLUE, MATCHA, PINK, WHITE, BROWN, STRAW, PURPLE, GREY] = ["#f5c945", "#ef4b3c", "#4c7ef3", "#96bb45", "#f78fb8", "#ffffff", "#a9703d", "#f1d27a", "#7b5cff", "#c9ccd1"];
const line = `stroke="${INK}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d: string, fill: string) => `<path d="${d}" fill="${fill}" ${line}/>`;
const c = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${line}/>`;
const head = (draw: string) => `<g transform="rotate(5 485 220)">${draw}</g>`;
const star = (x: number, y: number, r: number, fill: string) => p("M" + Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; return `${(x + q * Math.sin(a)).toFixed(0)} ${(y - q * Math.cos(a)).toFixed(0)}`; }).join("L") + "Z", fill);
const bow = (x: number, y: number, s: number, fill: string) => `<g transform="translate(${x} ${y}) scale(${s})">${p("M0 0C-30-55-105-70-100-15S-45 50 0 0ZM0 0C30-55 105-70 100-15S45 50 0 0Z", fill)}${p("M-10 10L-45 80L-5 62L10 85L20 12", fill)}${c(0, 0, 22, fill)}</g>`;

// Animal heads: they cover the person's head, hair and all.
const oval = (x: number, y: number, rx: number, ry: number, fill: string, turn = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${line} transform="rotate(${turn} ${x} ${y})"/>`;
const dot = (x: number, y: number, r: number, fill = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const eyes = (y = 330, dx = 78) => [495 - dx, 495 + dx].map((x) => dot(x, y, 21) + dot(x + 7, y - 7, 7, WHITE)).join("");
const nose = (y: number, fill = INK) => p(`M470 ${y}Q495 ${y - 14} 520 ${y}Q510 ${y + 30} 495 ${y + 30}T470 ${y}Z`, fill) + `<path d="M495 ${y + 30}v18M495 ${y + 48}q-25 28-52 6M495 ${y + 48}q25 28 52 6" fill="none" ${line}/>`;
const skull = (fill: string) => oval(495, 370, 215, 218, fill);
const whiskers = `<path d="M370 420l-120-20M372 450l-115 20M620 420l120-20M618 450l115 20" fill="none" ${line}/>`;
const ears = (fill: string, inner: string) => p("M305 300L300 90L450 185Z", fill) + p("M330 245L328 140L405 190Z", inner) + p("M540 185L690 90L685 300Z", fill) + p("M585 190L662 140L660 245Z", inner);
const round = (fill: string, inner: string) => [330, 660].map((x) => c(x, 200, 80, fill) + dot(x, 200, 40, inner)).join("");

export const HATS: Record<string, string> = {
  KepalaKucing: ears("#f6a64a", PINK) + skull("#f6a64a") + eyes() + `<path d="M455 175v50M495 165v62M535 175v50" fill="none" stroke="#c9772a" stroke-width="18" stroke-linecap="round"/>` + whiskers + nose(398, PINK),
  KepalaAnjing: skull("#e8c391") + oval(300, 330, 68, 160, BROWN, 18) + oval(690, 330, 68, 160, BROWN, -18) + oval(572, 322, 62, 70, BROWN) + eyes() + oval(495, 455, 115, 88, "#fff3dd") + nose(415) + p("M470 505q25 70 50 0Z", RED),
  KepalaBeruang: round(BROWN, "#d9a97a") + skull(BROWN) + eyes() + oval(495, 450, 105, 85, "#e9c9a1") + nose(412),
  KepalaKelinci: oval(405, 120, 55, 150, WHITE, -10) + oval(405, 120, 24, 105, PINK, -10) + oval(590, 120, 55, 150, WHITE, 12) + oval(590, 120, 24, 105, PINK, 12) + skull(WHITE) + eyes(335) + whiskers + nose(400, PINK) + p("M470 492h25v38h-25ZM497 492h25v38h-25Z", WHITE),
  KepalaPanda: round(INK, "#34352f") + skull(WHITE) + oval(415, 335, 58, 72, INK, 35) + oval(575, 335, 58, 72, INK, -35) + [418, 572].map((x) => dot(x, 330, 20, WHITE) + dot(x + 3, 333, 11)).join("") + nose(425),
  KepalaRubah: ears("#ef7a2f", INK) + skull("#ef7a2f") + p("M285 385Q390 360 495 455Q600 360 705 385Q680 560 495 588Q310 560 285 385Z", WHITE) + eyes(320) + nose(432),
  KepalaKatak: skull(MATCHA) + [385, 605].map((x) => c(x, 175, 82, MATCHA) + c(x, 175, 48, WHITE) + dot(x + 6, 178, 22)).join("") + `<path d="M355 430Q495 540 635 430" fill="none" ${line}/>` + dot(465, 360, 9) + dot(525, 360, 9) + dot(350, 405, 28, PINK) + dot(640, 405, 28, PINK),
  KepalaSinga: Array.from({ length: 14 }, (_, i) => c(495 + 215 * Math.sin((i * Math.PI) / 7), 360 - 215 * Math.cos((i * Math.PI) / 7), 70, "#b8641f")).join("") + c(495, 360, 230, "#b8641f") + [370, 620].map((x) => c(x, 220, 50, GOLD)).join("") + oval(495, 375, 175, 185, GOLD) + eyes(330, 70) + oval(495, 450, 90, 70, "#fff0c2") + nose(415) ,
  Topi: head(p("M320 235C320 90 480 60 570 90S660 180 655 235Z", BLUE) + p("M560 200C660 185 760 205 775 245C710 262 620 250 560 235Z", BLUE) + c(488, 82, 16, BLUE)),
  Pita: head(bow(350, 175, 1, RED)),
  Bunga: head([0, 72, 144, 216, 288].map((a) => `<ellipse cx="355" cy="148" rx="27" ry="40" fill="${PINK}" ${line} transform="rotate(${a} 355 185)"/>`).join("") + c(355, 185, 25, GOLD)),
  Bandana: head(p("M318 215C380 150 590 135 662 200L655 250C560 200 420 205 320 265Z", RED) + p("M325 240L240 220L280 262L235 305L325 265Z", RED) + [400, 485, 570].map((x) => `<circle cx="${x}" cy="${x === 485 ? 190 : 200}" r="9" fill="${WHITE}"/>`).join("")),
  Kupluk: head(p("M318 232C300 40 670 20 662 222Z", MATCHA) + p("M308 195C420 160 580 160 672 190L668 255C560 222 420 225 312 262Z", "#6f9430") + c(487, 62, 40, WHITE)),
  Tunas: head(`<path d="M485 140V75" ${line}/>` + p("M485 85C470 25 400 25 385 45C405 100 455 112 485 85Z", MATCHA) + p("M485 85C500 30 570 20 590 38C575 95 520 110 485 85Z", MATCHA)),
  JepitBintang: head(star(350, 210, 52, GOLD) + star(402, 148, 30, PINK)),
  TopiPesta: head(p("M400 190L505 20L585 178C520 200 460 205 400 190Z", PURPLE) + `<path d="M432 140l120-12M470 80l60-6" stroke="${GOLD}" stroke-width="18" fill="none"/>` + c(505, 28, 24, GOLD)),
  Headphone: head(`<path d="M335 400C270 40 700 40 668 340" fill="none" stroke="${INK}" stroke-width="38" stroke-linecap="round"/><path d="M335 400C270 40 700 40 668 340" fill="none" stroke="${RED}" stroke-width="18"/>` + `<rect x="285" y="350" width="80" height="140" rx="36" fill="${RED}" ${line}/>`),
  TopiKoki: head(p("M370 215C250 190 280 40 400 80C420 0 560 0 575 75C700 35 720 195 600 205Z", WHITE) + p("M370 180H600L595 245C520 225 450 228 375 245Z", WHITE)),
  HelmProyek: head(p("M325 230C325 40 645 40 655 225Z", GOLD) + p("M280 220C420 180 580 180 725 222L718 258C560 225 420 228 285 258Z", GOLD) + p("M455 88H525L535 195H448Z", "#ffe08a")),
  TopiJerami: head(`<ellipse cx="485" cy="215" rx="250" ry="62" fill="${STRAW}" ${line}/>` + p("M370 215C365 40 610 40 605 215C540 240 440 240 370 215Z", STRAW) + p("M371 170C450 200 530 200 604 170L605 215C540 240 440 240 370 215Z", RED)),
  TopiSanta: head(p("M330 225C330 80 480 40 560 80C660 100 720 180 735 290L660 215Z", RED) + p("M308 205C420 165 580 165 668 198L662 258C560 228 420 232 314 266Z", WHITE) + c(735, 300, 38, WHITE)),
  TopiWisuda: head(p("M370 155H600L605 235C530 260 450 260 365 235Z", INK) + `<path d="M485 45L730 125L485 205L240 125Z" fill="#23241f" ${line}/><path d="M485 125L680 150V285" fill="none" stroke="${GOLD}" stroke-width="12"/>` + p("M660 270H700L712 340H648Z", GOLD)),
  TelingaKucing: head(p("M330 235L320 60L450 150Z", INK) + p("M345 190L343 100L412 150Z", PINK) + p("M545 142L665 55L668 220Z", INK) + p("M580 145L643 100L645 180Z", PINK)),
  TelingaKelinci: head(p("M390 180C300 60 320 0 365 12S455 90 450 160Z", WHITE) + `<path d="M405 140C350 70 355 40 370 45S425 100 425 145Z" fill="${PINK}"/>` + p("M525 155C520 60 590-5 635 20S650 110 580 175Z", WHITE) + `<path d="M545 135C550 80 590 35 610 45S600 110 565 148Z" fill="${PINK}"/>`),
  TopiKoboi: head(p("M360 215C340 40 430 60 485 90C540 60 630 40 610 215Z", BROWN) + p("M230 150C270 235 380 195 485 198S700 235 745 148C760 255 640 285 485 270S210 255 230 150Z", BROWN) + p("M362 165C440 190 530 190 608 165L610 205H362Z", INK)),
  Tanduk: head(p("M345 220C250 180 270 80 325 50C320 120 370 140 420 165Z", RED) + p("M565 158C610 135 665 110 655 45C720 85 720 185 645 215Z", RED)),
  Tiara: head(p("M365 205L380 120L425 165L485 80L545 165L592 118L605 200C530 175 445 175 365 205Z", GREY) + c(485, 140, 16, BLUE) + c(410, 175, 10, PINK) + c(560, 172, 10, PINK)),
  Halo: `<ellipse cx="490" cy="62" rx="150" ry="40" fill="none" stroke="${INK}" stroke-width="40"/><ellipse cx="490" cy="62" rx="150" ry="40" fill="none" stroke="${GOLD}" stroke-width="22"/>`,
  TopiPenyihir: head(p("M365 205C420 130 450 20 560 15C620 12 650 45 690 90C640 70 595 80 590 110L610 200Z", "#3b2a78") + `<ellipse cx="487" cy="215" rx="235" ry="50" fill="#3b2a78" ${line}/>` + p("M377 180C450 205 530 205 603 178L610 205C530 235 450 235 366 207Z", GOLD) + star(505, 110, 28, GOLD)),
  TopiBajakLaut: head(p("M245 230C270 150 340 170 370 120C420 30 560 30 605 120C640 170 710 145 735 225C620 190 560 235 485 232S350 195 245 230Z", INK) + `<path d="M440 175l95-55M440 120l95 55" stroke="${WHITE}" stroke-width="14" stroke-linecap="round"/>` + c(487, 125, 30, WHITE) + `<circle cx="477" cy="122" r="7" fill="${INK}"/><circle cx="498" cy="122" r="7" fill="${INK}"/>` + `<path d="M270 218C360 195 420 235 487 232S620 195 715 215" fill="none" stroke="${GOLD}" stroke-width="12"/>`),
  MahkotaRaja: head(`<g transform="translate(0 22)">` + p("M345 220L318 48L420 125L485 25L550 125L655 45L628 215C540 190 440 190 345 220Z", GOLD) + p("M345 220C440 190 540 190 628 215L624 250C540 228 440 228 350 255Z", "#d9a520") + c(318, 48, 18, RED) + c(485, 25, 20, RED) + c(655, 45, 18, RED) + c(486, 160, 24, BLUE) + "</g>"),
};

// Clothing add-ons, written in a body name as "Body+Extra".
export const EXTRAS: Record<string, string> = {
  Dasi: p("M475 665H540L525 710L560 850L510 900L465 845L492 710Z", RED),
  Kalung: `<path d="M415 640C430 760 580 760 610 640" fill="none" stroke="${INK}" stroke-width="22"/><path d="M415 640C430 760 580 760 610 640" fill="none" stroke="${GREY}" stroke-width="10"/>` + p("M512 725L545 760L512 805L480 760Z", BLUE),
  DasiKupu: bow(505, 668, 0.8, PURPLE),
  Syal: p("M390 580C440 660 580 665 645 585L670 660C590 745 440 740 365 655Z", RED) + p("M420 690L385 890H475L492 710Z", RED) + `<path d="M395 835h82M402 800h80" stroke="${WHITE}" stroke-width="12"/>`,
  Medali: p("M440 640L505 770L575 640H535L505 705L478 640Z", BLUE) + c(505, 800, 55, GOLD) + star(505, 800, 32, WHITE),
  Headset: `<path d="M385 610C370 760 650 760 645 610" fill="none" stroke="${INK}" stroke-width="40" stroke-linecap="round"/>` + `<rect x="335" y="600" width="85" height="115" rx="34" fill="${MATCHA}" ${line}/><rect x="605" y="600" width="85" height="115" rx="34" fill="${MATCHA}" ${line}/>`,
  RantaiEmas: `<path d="M405 645C400 880 625 880 620 645" fill="none" stroke="${INK}" stroke-width="40"/><path d="M405 645C400 880 625 880 620 645" fill="none" stroke="${GOLD}" stroke-width="24" stroke-dasharray="34 8"/>` + c(512, 835, 52, GOLD) + star(512, 835, 30, "#fff6cc"),
};
