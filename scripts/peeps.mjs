// Draws the character avatars in public/peeps/: Open Peeps busts (CC0, via
// react-peeps) in a colored circle. Order matters: the file number is stored
// as "peep-N" and priced in lib/avatar.ts.
//
//   node scripts/peeps.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import pkg from "react-peeps";
import { HATS as DRAWN } from "../lib/rakit-extras.ts";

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
  // 12 onward, cheapest first.
  [MATCHA, { body: "Hoodie", face: "Smile", hair: "Short" }],
  [BUTTER, { body: "PoloSweater", face: "Calm", hair: "ShortCurly" }],
  [ROSE, { body: "Geek", face: "Driven", hair: "ShortMessy" }],
  [SKY, { body: "ButtonShirt", face: "Driven", hair: "BaldTop" }],
  [ROSE, { body: "Sweater", face: "Driven", hair: "Turban", facialHair: "FullMajestic" }],
  [MATCHA, { body: "Sweater", face: "Smile", hair: "ShortCurly" }],
  [PEACH, { body: "ButtonShirt", face: "Cute", hair: "ShortScratch", facialHair: "Chin" }],
  [MATCHA, { body: "ArmsCrossed", face: "Serious", hair: "ShortWavy" }],
  [BUTTER, { body: "Sweater", face: "Smile", hair: "FlatTop" }],
  [PEACH, { body: "Hoodie", face: "Calm", hair: "Pomp" }],
  [MATCHA, { body: "Geek", face: "Smile", hair: "ShavedSides" }],
  [ROSE, { body: "Turtleneck", face: "Driven", hair: "ShavedRight" }],
  [SKY, { body: "Sweater", face: "Cheeky", hair: "TwistsVolumed" }],
  [MATCHA, { body: "Turtleneck", face: "Smile", hair: "Beanie", accessory: "GlassRoundThick" }],
  [PEACH, { body: "PoloSweater", face: "Cute", hair: "ShortMessy", facialHair: "Painters" }],
  [SKY, { body: "Geek", face: "Cheeky", hair: "Beanie" }],
  [SKY, { body: "Turtleneck", face: "Cheeky", hair: "ShortVolumed", accessory: "GlassRound" }],
  [ROSE, { body: "BlazerBlackTee", face: "Solemn", hair: "FlatTopLong", facialHair: "Goatee" }],
  [SKY, { body: "PoloSweater", face: "Driven", hair: "Mohawk", facialHair: "MoustacheThin" }],
  [MATCHA, { body: "BlazerBlackTee", face: "Serious", hair: "CornRows", accessory: "GlassAviator" }],
  [BUTTER, { body: "Hoodie", face: "Smile", hair: "Afro" }],
  [ROSE, { body: "PoloSweater", face: "Solemn", hair: "Bald", facialHair: "FullMedium" }],
  [ROSE, { body: "Hoodie", face: "Driven", hair: "FlatTop", accessory: "GlassClubmaster" }],
  [PEACH, { body: "ArmsCrossed", face: "Cute", hair: "Twists", facialHair: "Full" }],
  [BUTTER, { body: "ArmsCrossed", face: "Calm", hair: "HatHip" }],
  [PEACH, { body: "Turtleneck", face: "Calm", hair: "GrayShort", facialHair: "GrayFull" }],
  [MATCHA, { body: "PoloSweater", face: "Serious", hair: "MohawkDino", accessory: "SunglassClubmaster" }],
  [MATCHA, { body: "ButtonShirt", face: "Serious", hair: "ShortVolumed", accessory: "SunglassWayfarer" }],
  [BUTTER, { body: "ButtonShirt", face: "Calm", hair: "ShavedWavy", accessory: "SunglassWayfarer" }],
  [BUTTER, { body: "BlazerBlackTee", face: "Calm", hair: "Pomp", facialHair: "Handlebars" }],
  // 42 onward: more faces, cheapest first.
  [MATCHA, { body: "StripedShirt", face: "SmileTeeth", hair: "BantuKnots" }],
  [BUTTER, { body: "SweaterDots", face: "SmileBig", hair: "Buns" }],
  [ROSE, { body: "Shirt", face: "Smile", hair: "BunFancy" }],
  [PEACH, { body: "PocketShirt", face: "Cute", hair: "MediumBangsFilled" }],
  [SKY, { body: "SportyShirt", face: "Smile", hair: "Bangs" }],
  [PEACH, { body: "Dress", face: "Cute", hair: "Long" }],
  [SKY, { body: "DotJacket", face: "Calm", hair: "MediumShade" }],
  [MATCHA, { body: "StripedShirt", face: "Serious", hair: "ShavedSides" }],
  [BUTTER, { body: "Turtleneck", face: "Concerned", hair: "Bun" }],
  [ROSE, { body: "Hoodie", face: "EyesClosed", hair: "Medium" }],
  [BUTTER, { body: "ShirtCoat", face: "Smile", hair: "MediumShort", accessory: "GlassRound" }],
  [ROSE, { body: "Sweater", face: "Suspicious", hair: "BaldSides" }],
  [PEACH, { body: "PointingUp", face: "Smile", hair: "ShortWavy" }],
  [SKY, { body: "Device", face: "Calm", hair: "BangsFilled" }],
  [MATCHA, { body: "Paper", face: "Concerned", hair: "Bear" }],
  [SKY, { body: "Explaining", face: "Explaining", hair: "ShortCurly" }],
  [MATCHA, { body: "StripedShirt", face: "SmileLol", hair: "Hijab" }],
  [BUTTER, { body: "Thunder", face: "Angry", hair: "CornRows" }],
  [ROSE, { body: "Coffee", face: "EatingHappy", hair: "BunCurly" }],
  [PEACH, { body: "Whatever", face: "Contempt", hair: "LongCurly" }],
  [ROSE, { body: "SweaterDots", face: "Tired", hair: "ShortScratch", accessory: "GlassRoundThick" }],
  [PEACH, { body: "Dress", face: "SmileBig", hair: "LongAfro" }],
  [SKY, { body: "Shirt", face: "Angry", hair: "BaldTop", facialHair: "Chin" }],
  [MATCHA, { body: "FurJacket", face: "Calm", hair: "GrayMedium" }],
  [BUTTER, { body: "Gaming", face: "SmileTeeth", hair: "Beanie" }],
  [MATCHA, { body: "ArmsCrossed", face: "Suspicious", hair: "MohawkDino" }],
  [BUTTER, { body: "DotJacket", face: "VeryAngry", hair: "Pomp" }],
  [ROSE, { body: "Selena", face: "Awe", hair: "Bun" }],
  [PEACH, { body: "PocketShirt", face: "Solemn", hair: "Twists", accessory: "GlassButterfly" }],
  [SKY, { body: "SportyShirt", face: "Driven", hair: "CornRowsFilled" }],
  [PEACH, { body: "Hoodie", face: "SmileTeeth", hair: "Turban", facialHair: "Full" }],
  [SKY, { body: "StripedShirt", face: "EatingHappy", hair: "BantuKnots", accessory: "GlassButterflyOutline" }],
  [MATCHA, { body: "Killer", face: "Cheeky", hair: "Mohawk", accessory: "SunglassClubmaster" }],
  [BUTTER, { body: "Turtleneck", face: "Fear", hair: "TwistsVolumed" }],
  [ROSE, { body: "SweaterDots", face: "OldAged", hair: "GrayBun", accessory: "GlassRound" }],
  [BUTTER, { body: "BlazerBlackTee", face: "Blank", hair: "Short", accessory: "Eyepatch" }],
  [ROSE, { body: "ShirtCoat", face: "Smile", hair: "DocSurgery" }],
  [PEACH, { body: "Shirt", face: "ConcernedFear", hair: "MediumStraight" }],
  [SKY, { body: "PointingUp", face: "LoveGrin", hair: "BunFancy" }],
  [MATCHA, { body: "Coffee", face: "EyesClosed", hair: "Turban", facialHair: "GrayFull" }],
  [SKY, { body: "Thunder", face: "Rage", hair: "MohawkDino" }],
  [MATCHA, { body: "Device", face: "LoveGrinTeeth", hair: "Buns" }],
  [BUTTER, { body: "Dress", face: "LoveGrin", hair: "Hijab" }],
  [ROSE, { body: "FurJacket", face: "Contempt", hair: "LongBangs", accessory: "SunglassWayfarer" }],
  [PEACH, { body: "Gaming", face: "Hectic", hair: "ShortMessy" }],
  [ROSE, { body: "Paper", face: "Smile", hair: "DocBouffant", accessory: "GlassRoundThick" }],
  [PEACH, { body: "Explaining", face: "SmileLol", hair: "Afro" }],
  [SKY, { body: "Selena", face: "Cute", hair: "LongCurly", accessory: "GlassAviator" }],
  [MATCHA, { body: "StripedShirt", face: "Cyclops", hair: "BantuKnots" }],
  [BUTTER, { body: "Turtleneck", face: "Cyclops", hair: "BaldTop" }],
  [MATCHA, { body: "SweaterDots", face: "Monster", hair: "MediumStraight" }],
  [BUTTER, { body: "Hoodie", face: "Monster", hair: "Hijab" }],
  [ROSE, { body: "Killer", face: "Cyclops", hair: "Mohawk" }],
  [PEACH, { body: "Dress", face: "Monster", hair: "LongAfro" }],
  [SKY, { body: "FurJacket", face: "Cyclops", hair: "Pomp", facialHair: "MajesticHandlebars" }],
  [PEACH, { body: "Thunder", face: "Monster", hair: "Bear" }],
  [SKY, { body: "PointingUp", face: "SmileTeeth", hair: "DocShield" }],
  [MATCHA, { body: "BlazerBlackTee", face: "Monster", hair: "Turban", facialHair: "FullMajestic" }],
];

// 100 onward: 40 everyday people (free), 30 dressed up, 30 monsters. Picked by
// formula, so keep these lists as they are: the file number is stored.
const pick = (list, n) => list[n % list.length];
const COLORS = [MATCHA, PEACH, BUTTER, SKY, ROSE];
const MEN = ["Short", "ShortCurly", "ShortMessy", "ShortVolumed", "ShortWavy", "ShortScratch", "Pomp", "FlatTop", "FlatTopLong", "ShavedSides", "ShavedRight", "ShavedWavy", "Bald", "BaldSides", "BaldTop", "Twists", "TwistsVolumed", "CornRows", "Afro", "Mohawk", "GrayShort"];
const WOMEN = ["Long", "LongBangs", "LongCurly", "LongAfro", "Medium", "MediumBangs", "MediumBangsFilled", "MediumLong", "MediumShort", "MediumStraight", "MediumShade", "Bangs", "BangsFilled", "Bun", "BunCurly", "BunFancy", "Buns", "BantuKnots", "Hijab", "CornRowsFilled", "GrayBun", "GrayMedium"];
const HATS = ["Beanie", "HatHip", "Turban", "BunFancy", "DocBouffant", "DocSurgery", "DocShield", "Bear", "MohawkDino", "Hijab"];
const CALM = ["Smile", "Calm", "Cute", "Driven", "SmileBig", "Serious", "Solemn", "Cheeky", "SmileLol", "SmileTeeth", "EyesClosed", "Awe", "CalmNM", "SmileNM", "CheersNM", "Explaining", "EatingHappy", "OldAged", "Concerned", "Blank"];
const WILD = ["LoveGrin", "LoveGrinTeeth", "Rage", "VeryAngry", "Angry", "Hectic", "Fear", "ConcernedFear", "Contempt", "Suspicious", "Tired"];
const TOPS = ["Hoodie", "Turtleneck", "Sweater", "ButtonShirt", "PoloSweater", "BlazerBlackTee", "Shirt", "SweaterDots", "Geek", "ArmsCrossed", "StripedShirt", "PocketShirt", "SportyShirt", "DotJacket", "Dress", "ShirtCoat", "Gaming", "Device", "Coffee", "FurJacket", "ShirtFilled", "Whatever", "Paper", "Explaining", "PointingUp", "Selena", "Thunder", "Killer"];
const SPECS = ["GlassRound", "GlassRoundThick", "GlassAviator", "GlassClubmaster", "GlassButterfly", "SunglassClubmaster", "SunglassWayfarer", "Eyepatch", "GlassButterflyOutline"];
const BEARDS = ["Chin", "MoustacheThin", "Goatee", "GoateeCircle", "Full", "FullMedium", "Painters", "Dali", "Imperial", "Yosemite", "Handlebars", "MajesticHandlebars", "FullMajestic", "GrayFull", "PaintersFilled", "Swashbuckler"];
for (let n = 0; n < 40; n++) {
  const man = n % 2 === 0, k = n >> 1;
  CREW.push([pick(COLORS, n + (n >> 2)), { hair: pick(man ? MEN : WOMEN, k), face: pick(CALM, n * 3 + 1), body: pick(TOPS, n * 5 + 2), ...(n % 7 === 3 && { accessory: pick(SPECS, k) }) }]);
}
for (let n = 0; n < 30; n++) {
  const man = n % 2 === 0, k = n >> 1;
  CREW.push([pick(COLORS, n + 2), { hair: n % 3 === 0 ? pick(HATS, n / 3) : pick(man ? MEN : WOMEN, k + 7), face: pick(n % 2 ? CALM : WILD, n), body: pick(TOPS, n * 9 + 5), accessory: pick(SPECS, n), ...(man && { facialHair: pick(BEARDS, k) }) }]);
}
for (let n = 0; n < 30; n++) {
  const hair = pick([...HATS, ...MEN, ...WOMEN], n * 7 + 3);
  CREW.push([pick(COLORS, n + (n >> 1)), { hair, face: pick(["Monster", "Cyclops", "Monster", "Cyclops", "Rage"], n), body: pick(TOPS, n * 3 + 11), ...(n % 6 === 5 && { facialHair: pick(BEARDS, n) }) }]);
}
// 200 onward: animal heads on a body (the head is drawn over the person's).
["KepalaKucing", "KepalaAnjing", "KepalaBeruang", "KepalaKelinci", "KepalaPanda", "KepalaRubah", "KepalaKatak", "KepalaSinga"].forEach((animal, n) =>
  CREW.push([pick(COLORS, n + 3), { hair: "Bald", face: "Blank", body: pick(["Hoodie", "StripedShirt", "BlazerBlackTee", "Sweater", "SweaterDots", "ButtonShirt", "Turtleneck", "PoloSweater"], n) }, DRAWN[animal]]),
);

mkdirSync("public/peeps", { recursive: true });
CREW.forEach(([bg, parts, over = ""], i) => {
  const peep = renderToStaticMarkup(h(Peep, { ...parts, strokeColor: INK, backgroundColor: "#ffffff" }))
    .replace(/<svg[^>]*>/, "")
    .replace(/<\/svg>$/, "");
  writeFileSync(
    `public/peeps/${i}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900" width="320" height="320"><clipPath id="c"><circle cx="450" cy="450" r="450"/></clipPath><g clip-path="url(#c)"><rect width="900" height="900" fill="${bg}"/><g transform="translate(25 65)">${peep}</g>${over}</g></svg>`,
  );
});
writeFileSync("public/peeps/LICENSE.txt", "Open Peeps oleh Pablo Stanley (https://www.openpeeps.com), lisensi CC0 1.0, lewat paket react-peeps (MIT).\n");
console.log(CREW.length, "peeps");
