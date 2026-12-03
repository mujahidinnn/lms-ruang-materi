// The Peeps builder ("Rakit sendiri"). A value is "r-H-F-G-B-C-W[-D]": hair,
// face, glasses, beard, clothes, background and head decoration (left out
// when none), each an index into these lists. Append only: a stored avatar
// points at positions. react-peeps itself is loaded only by the server route
// that draws them. "at" is the slot's position in the value.
export const SLOTS = [
  {
    key: "h", at: 0, label: "Rambut", prop: "hair",
    names: ["ShortCurly", "ShortVolumed", "Short", "ShortMessy", "Hijab", "MediumBangs", "LongBangs", "ShortWavy", "MediumStraight", "Bun", "FlatTop", "Long", "Pomp", "ShortScratch", "Medium", "LongCurly", "Buns", "MediumShort", "ShavedSides", "ShavedWavy", "MediumLong", "BunCurly", "Turban", "ShavedRight", "Afro", "Twists", "CornRows", "Beanie", "BantuKnots", "FlatTopLong", "TwistsVolumed", "BangsFilled", "Mohawk", "HatHip", "LongAfro", "BunFancy", "MohawkDino", "CornRowsFilled", "MediumShade", "GrayMedium", "Bald", "BaldSides", "BaldTop", "Bangs", "MediumBangsFilled", "GrayBun", "GrayShort", "DocBouffant", "DocSurgery", "DocShield", "Bear"],
    // [first, last, price]; positions outside every range are free.
    ranges: [[12, 23, 40], [24, 31, 80], [32, 35, 120], [36, 39, 150], [47, 48, 80], [49, 49, 120], [50, 50, 200]],
  },
  {
    key: "f", at: 1, label: "Wajah", prop: "face",
    names: ["Smile", "Calm", "Cute", "Driven", "SmileBig", "Serious", "Solemn", "Blank", "Cheeky", "SmileLol", "Suspicious", "Explaining", "EyesClosed", "SmileTeeth", "Awe", "LoveGrin", "EatingHappy", "Tired", "Concerned", "OldAged", "CalmNM", "SmileNM", "CheersNM", "Contempt", "ConcernedFear", "Fear", "Angry", "VeryAngry", "Hectic", "LoveGrinTeeth", "Rage", "Cyclops", "Monster"],
    ranges: [[8, 13, 30], [14, 17, 80], [23, 25, 40], [26, 29, 80], [30, 30, 150], [31, 31, 200], [32, 32, 300]],
  },
  {
    key: "g", at: 2, label: "Kacamata", prop: "accessory",
    names: ["None", "GlassRound", "GlassRoundThick", "GlassAviator", "GlassClubmaster", "GlassButterfly", "GlassButterflyOutline", "SunglassClubmaster", "SunglassWayfarer", "Eyepatch"],
    ranges: [[3, 6, 40], [7, 8, 80], [9, 9, 120]],
  },
  {
    key: "b", at: 3, label: "Kumis", prop: "facialHair",
    names: ["None", "Chin", "MoustacheThin", "Goatee", "GoateeCircle", "Full", "FullMedium", "Painters", "Dali", "Imperial", "Yosemite", "Handlebars", "MajesticHandlebars", "FullMajestic", "GrayFull", "PaintersFilled", "Swashbuckler"],
    ranges: [[4, 10, 30], [11, 16, 80]],
  },
  {
    key: "c", at: 4, label: "Baju", prop: "body",
    names: ["Hoodie", "Turtleneck", "Sweater", "ButtonShirt", "PoloSweater", "BlazerBlackTee", "Shirt", "SweaterDots", "Geek", "ArmsCrossed", "StripedShirt", "PocketShirt", "SportyShirt", "DotJacket", "Dress", "ShirtCoat", "Gaming", "Device", "Coffee", "FurJacket", "ShirtFilled", "Whatever", "Paper", "Explaining", "PointingUp", "Shirt+Dasi", "Turtleneck+Kalung", "ButtonShirt+DasiKupu", "Sweater+Syal", "Selena", "Thunder", "Killer", "BlazerBlackTee+Medali", "Hoodie+Headset", "BlazerBlackTee+RantaiEmas"],
    ranges: [[8, 15, 40], [16, 19, 100], [23, 25, 40], [26, 29, 80], [30, 33, 150], [34, 34, 300]],
  },
  {
    key: "d", at: 6, label: "Hiasan", prop: "",
    names: ["None", "Topi", "Pita", "Bunga", "Bandana", "Kupluk", "Tunas", "JepitBintang", "TopiPesta", "Headphone", "TopiKoki", "HelmProyek", "TopiJerami", "TopiSanta", "TopiWisuda", "TelingaKucing", "TelingaKelinci", "TopiKoboi", "Tanduk", "Tiara", "Halo", "TopiPenyihir", "TopiBajakLaut", "MahkotaRaja", "KepalaKucing", "KepalaAnjing", "KepalaBeruang", "KepalaKelinci", "KepalaPanda", "KepalaRubah", "KepalaKatak", "KepalaSinga"],
    ranges: [[6, 8, 40], [9, 11, 60], [12, 15, 80], [16, 18, 100], [19, 21, 150], [22, 22, 200], [23, 23, 300], [24, 27, 40], [28, 31, 80]],
  },
] as const;

export const BACKGROUNDS = ["#c6e59a", "#ffd3b8", "#fbe58c", "#c9dcff", "#f7c9de", "#ffffff", "#e2d4ff", "#bfeee0", "#ffb4a8", "#d9d9d0", "#96bb45", "#ffd166"];

export const BG_AT = 5;
const SIZES: number[] = [];
for (const s of SLOTS) SIZES[s.at] = s.names.length;
SIZES[BG_AT] = BACKGROUNDS.length;

// The seven indexes of a builder value, or null when it is not one.
export const parseRakit = (v?: string | null) => {
  const m = v?.match(/^r((?:-(?:0|[1-9]\d?)){6,7})$/);
  if (!m) return null;
  const n = m[1].slice(1).split("-").map(Number);
  if (n.length === 6) n.push(0);
  return n.every((x, i) => x < SIZES[i]) ? n : null;
};
export const toRakit = (n: number[]) => `r-${(n[6] ? n : n.slice(0, 6)).join("-")}`;
