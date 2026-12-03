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
