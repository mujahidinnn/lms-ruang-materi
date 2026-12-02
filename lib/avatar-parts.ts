// The Peeps builder ("Rakit sendiri"). A value is "r-H-F-G-B-C-W": hair,
// face, glasses, beard, clothes and background, each an index into these
// lists. Append only: a stored avatar points at positions. react-peeps itself
// is loaded only by the server route that draws them.
export const SLOTS = [
  {
    key: "h", label: "Rambut", prop: "hair",
    names: ["ShortCurly", "ShortVolumed", "Short", "ShortMessy", "Hijab", "MediumBangs", "LongBangs", "ShortWavy", "MediumStraight", "Bun", "FlatTop", "Long", "Pomp", "ShortScratch", "Medium", "LongCurly", "Buns", "MediumShort", "ShavedSides", "ShavedWavy", "MediumLong", "BunCurly", "Turban", "ShavedRight", "Afro", "Twists", "CornRows", "Beanie", "BantuKnots", "FlatTopLong", "TwistsVolumed", "BangsFilled", "Mohawk", "HatHip", "LongAfro", "BunFancy", "MohawkDino", "CornRowsFilled", "MediumShade", "GrayMedium"],
    // [first, last, price]; positions outside every range are free.
    ranges: [[12, 23, 40], [24, 31, 80], [32, 35, 120], [36, 39, 150]],
  },
  {
    key: "f", label: "Wajah", prop: "face",
    names: ["Smile", "Calm", "Cute", "Driven", "SmileBig", "Serious", "Solemn", "Blank", "Cheeky", "SmileLol", "Suspicious", "Explaining", "EyesClosed", "SmileTeeth", "Awe", "LoveGrin", "EatingHappy", "Tired"],
    ranges: [[8, 13, 30], [14, 17, 80]],
  },
  {
    key: "g", label: "Kacamata", prop: "accessory",
    names: ["None", "GlassRound", "GlassRoundThick", "GlassAviator", "GlassClubmaster", "GlassButterfly", "GlassButterflyOutline", "SunglassClubmaster", "SunglassWayfarer", "Eyepatch"],
    ranges: [[3, 6, 40], [7, 8, 80], [9, 9, 120]],
  },
  {
    key: "b", label: "Kumis", prop: "facialHair",
    names: ["None", "Chin", "MoustacheThin", "Goatee", "GoateeCircle", "Full", "FullMedium", "Painters", "Dali", "Imperial", "Yosemite", "Handlebars", "MajesticHandlebars", "FullMajestic", "GrayFull", "PaintersFilled", "Swashbuckler"],
    ranges: [[4, 10, 30], [11, 16, 80]],
  },
  {
    key: "c", label: "Baju", prop: "body",
    names: ["Hoodie", "Turtleneck", "Sweater", "ButtonShirt", "PoloSweater", "BlazerBlackTee", "Shirt", "SweaterDots", "Geek", "ArmsCrossed", "StripedShirt", "PocketShirt", "SportyShirt", "DotJacket", "Dress", "ShirtCoat", "Gaming", "Device", "Coffee", "FurJacket"],
    ranges: [[8, 15, 40], [16, 19, 100]],
  },
] as const;

export const BACKGROUNDS = ["#c6e59a", "#ffd3b8", "#fbe58c", "#c9dcff", "#f7c9de", "#ffffff", "#e2d4ff", "#bfeee0", "#ffb4a8", "#d9d9d0", "#96bb45", "#ffd166"];

const SIZES = [...SLOTS.map((s) => s.names.length), BACKGROUNDS.length];

// The six indexes of a builder value, or null when it is not one.
export const parseRakit = (v?: string | null) => {
  const m = v?.match(/^r((?:-(?:0|[1-9]\d?)){6})$/);
  const n = m?.[1].slice(1).split("-").map(Number);
  return n && n.every((x, i) => x < SIZES[i]) ? n : null;
};
export const toRakit = (n: number[]) => `r-${n.join("-")}`;
