// Draws the character avatars in public/peeps/: Open Peeps busts (CC0, via
// react-peeps) in a colored circle. Order matters: the file number is stored
// as "peep-N" and priced in lib/avatar.ts.
//
//   node scripts/peeps.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import pkg from "react-peeps";

const Peep = pkg.default ?? pkg;
const INK = "#0f100d";
const [MATCHA, PEACH, BUTTER, SKY, ROSE] = ["#c6e59a", "#ffd3b8", "#fbe58c", "#c9dcff", "#f7c9de"];
const CREW = [
  [MATCHA, { body: "Hoodie", face: "Smile", hair: "ShortCurly" }],
  [PEACH, { body: "Turtleneck", face: "Calm", hair: "Hijab" }],
  [BUTTER, { body: "Sweater", face: "Cute", hair: "MediumBangs" }],
  [SKY, { body: "ButtonShirt", face: "Driven", hair: "ShortVolumed" }],
  [ROSE, { body: "PoloSweater", face: "Smile", hair: "LongBangs", accessory: "GlassRound" }],
  [MATCHA, { body: "Geek", face: "Smile", hair: "ShortMessy", accessory: "GlassRoundThick" }],
  [SKY, { body: "BlazerBlackTee", face: "Smile", hair: "Hijab", accessory: "GlassRoundThick" }],
  [PEACH, { body: "ArmsCrossed", face: "Cheeky", hair: "ShortWavy" }],
  [BUTTER, { body: "Hoodie", face: "Cute", hair: "Afro" }],
  [ROSE, { body: "Sweater", face: "Calm", hair: "MediumStraight", accessory: "SunglassWayfarer" }],
  [SKY, { body: "Turtleneck", face: "Driven", hair: "Mohawk", accessory: "SunglassClubmaster" }],
  [BUTTER, { body: "BlazerBlackTee", face: "Cute", hair: "Bun", accessory: "SunglassWayfarer" }],
];

mkdirSync("public/peeps", { recursive: true });
CREW.forEach(([bg, parts], i) => {
  const peep = renderToStaticMarkup(h(Peep, { ...parts, strokeColor: INK, backgroundColor: "#ffffff" }))
    .replace(/<svg[^>]*>/, "")
    .replace(/<\/svg>$/, "");
  writeFileSync(
    `public/peeps/${i}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900" width="320" height="320"><clipPath id="c"><circle cx="450" cy="450" r="450"/></clipPath><g clip-path="url(#c)"><rect width="900" height="900" fill="${bg}"/><g transform="translate(25 65)">${peep}</g></g></svg>`,
  );
});
writeFileSync("public/peeps/LICENSE.txt", "Open Peeps oleh Pablo Stanley (https://www.openpeeps.com), lisensi CC0 1.0, lewat paket react-peeps (MIT).\n");
console.log(CREW.length, "peeps");
