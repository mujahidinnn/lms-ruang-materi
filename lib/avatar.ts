import { EFFECTS, splitFx } from "./avatar-fx";
import { parseRakit, SLOTS, toRakit, BACKGROUNDS, BG_AT } from "./avatar-parts";

// A learner's avatar is a short text: "bg-face-accessory" (drawn by
// components/profil/Avatar), "peep-N" (a character in public/peeps, made by
// scripts/peeps.mjs), "google", or empty. Nothing is uploaded.
// Window event that opens the avatar picker; detail: a part to try on.
export const OPEN_AVATAR = "rm:avatar";
export const PARTS = 6;
export const PEEPS = 208;
export const AVATAR_RE = /^(google|[0-5]-[0-5]-[0-5]|peep-([0-9]|[1-9][0-9]|1[0-9][0-9]|20[0-7])|r(-(0|[1-9][0-9]?)){6,7})(~e-(1[0-8]|[0-9]))?$/;
// A part: "row-index" (row 0 color, 1 face, 2 accessory) or a character.
export const PART_RE = /^([0-2]-[0-5]|peep-([0-9]|[1-9][0-9]|1[0-9][0-9]|20[0-7])|[hfgbcd]-(0|[1-9][0-9]?)|e-(1[0-8]|[0-9]))$/;
// The image of a character or a built avatar, null for anything else.
export const peepSrc = (v?: string | null) => {
  if (v && /^peep-([0-9]|[1-9][0-9]|1[0-9][0-9]|20[0-7])$/.test(v)) return `/peeps/${v.slice(5)}.svg`;
  return parseRakit(v) ? `/peeps/r/${v}.svg` : null;
};
// The priced part ids a value is made of.
export const partsOf = (v: string) => {
  const built = parseRakit(v);
  if (built) return SLOTS.map((s) => `${s.key}-${built[s.at]}`);
  return v.startsWith("peep-") ? [v] : v.split("-").map((i, row) => `${row}-${i}`);
};

// The only remote photo ever shown or fetched: Google's image host.
export const googlePhoto = (v?: string | null) => (v && /^https:\/\/lh[0-9]\.googleusercontent\.com\//.test(v) ? v : null);

// Points come only from things that cannot be repeated for more.
export const POINTS = { bab: 10, ujian: 50, badge: 100 };

// Priced parts; every other part is free. badge: also needs that many badges.
// The database holds the same table (avatar_price); avatar.test.ts compares.
export const PRICES: Record<string, { price: number; badge?: number }> = {
  "0-3": { price: 40 },
  "0-4": { price: 60 },
  "0-5": { price: 80 },
  "1-3": { price: 50 },
  "1-4": { price: 80 },
  "1-5": { price: 120 },
  "2-2": { price: 30 },
  "2-3": { price: 80 },
  "2-4": { price: 150 },
  "2-5": { price: 300, badge: 1 },
  "peep-4": { price: 60 },
  "peep-5": { price: 60 },
  "peep-6": { price: 100 },
  "peep-7": { price: 100 },
  "peep-8": { price: 150 },
  "peep-9": { price: 150 },
  "peep-10": { price: 200 },
  "peep-11": { price: 300 },
  "peep-18": { price: 200 },
  "peep-19": { price: 200 },
  "peep-20": { price: 150 },
  "peep-21": { price: 150 },
  "peep-22": { price: 150 },
  "peep-23": { price: 200 },
  "peep-24": { price: 200 },
  "peep-25": { price: 200 },
  "peep-26": { price: 200 },
  "peep-27": { price: 200 },
  "peep-28": { price: 200 },
  "peep-29": { price: 80 },
  "peep-30": { price: 200 },
  "peep-31": { price: 300 },
  "peep-32": { price: 200 },
  "peep-33": { price: 80 },
  "peep-34": { price: 200 },
  "peep-35": { price: 300 },
  "peep-36": { price: 300 },
  "peep-37": { price: 200 },
  "peep-38": { price: 80 },
  "peep-39": { price: 300 },
  "peep-40": { price: 300 },
  "peep-41": { price: 300 },
  "peep-54": { price: 200 },
  "peep-55": { price: 200 },
  "peep-56": { price: 80 },
  "peep-57": { price: 150 },
  "peep-58": { price: 200 },
  "peep-59": { price: 80 },
  "peep-60": { price: 80 },
  "peep-61": { price: 80 },
  "peep-62": { price: 80 },
  "peep-63": { price: 200 },
  "peep-64": { price: 80 },
  "peep-65": { price: 200 },
  "peep-66": { price: 300 },
  "peep-67": { price: 80 },
  "peep-68": { price: 80 },
  "peep-69": { price: 80 },
  "peep-70": { price: 80 },
  "peep-71": { price: 200 },
  "peep-72": { price: 300 },
  "peep-73": { price: 80 },
  "peep-74": { price: 300 },
  "peep-75": { price: 80 },
  "peep-76": { price: 80 },
  "peep-77": { price: 80 },
  "peep-78": { price: 80 },
  "peep-79": { price: 80 },
  "peep-80": { price: 80 },
  "peep-81": { price: 300 },
  "peep-82": { price: 80 },
  "peep-83": { price: 80 },
  "peep-84": { price: 80 },
  "peep-85": { price: 80 },
  "peep-86": { price: 80 },
  "peep-87": { price: 80 },
  "peep-88": { price: 200 },
  "peep-89": { price: 300 },
  "peep-90": { price: 40 },
  "peep-91": { price: 40 },
  "peep-92": { price: 40 },
  "peep-93": { price: 40 },
  "peep-94": { price: 40 },
  "peep-95": { price: 40 },
  "peep-96": { price: 40 },
  "peep-97": { price: 40 },
  "peep-98": { price: 80 },
  "peep-99": { price: 40 },
  "peep-140": { price: 80 },
  "peep-141": { price: 200 },
  "peep-142": { price: 80 },
  "peep-143": { price: 300 },
  "peep-144": { price: 80 },
  "peep-145": { price: 300 },
  "peep-146": { price: 80 },
  "peep-147": { price: 80 },
  "peep-148": { price: 80 },
  "peep-149": { price: 300 },
  "peep-150": { price: 80 },
  "peep-151": { price: 80 },
  "peep-152": { price: 80 },
  "peep-153": { price: 300 },
  "peep-154": { price: 80 },
  "peep-155": { price: 80 },
  "peep-156": { price: 80 },
  "peep-157": { price: 80 },
  "peep-158": { price: 80 },
  "peep-159": { price: 80 },
  "peep-160": { price: 80 },
  "peep-161": { price: 80 },
  "peep-162": { price: 80 },
  "peep-163": { price: 300 },
  "peep-164": { price: 80 },
  "peep-165": { price: 80 },
  "peep-166": { price: 80 },
  "peep-167": { price: 300 },
  "peep-168": { price: 80 },
  "peep-169": { price: 300 },
  "peep-170": { price: 40 },
  "peep-171": { price: 40 },
  "peep-172": { price: 40 },
  "peep-173": { price: 40 },
  "peep-174": { price: 80 },
  "peep-175": { price: 40 },
  "peep-176": { price: 40 },
  "peep-177": { price: 60 },
  "peep-178": { price: 60 },
  "peep-179": { price: 80 },
  "peep-180": { price: 60 },
  "peep-181": { price: 60 },
  "peep-182": { price: 60 },
  "peep-183": { price: 60 },
  "peep-184": { price: 80 },
  "peep-185": { price: 60 },
  "peep-186": { price: 60 },
  "peep-187": { price: 60 },
  "peep-188": { price: 60 },
  "peep-189": { price: 80 },
  "peep-190": { price: 60 },
  "peep-191": { price: 60 },
  "peep-192": { price: 60 },
  "peep-193": { price: 60 },
  "peep-194": { price: 80 },
  "peep-195": { price: 60 },
  "peep-196": { price: 60 },
  "peep-197": { price: 60 },
  "peep-198": { price: 60 },
  "peep-199": { price: 80 },
  "peep-200": { price: 60 },
  "peep-201": { price: 60 },
  "peep-202": { price: 60 },
  "peep-203": { price: 60 },
  "peep-204": { price: 80 },
  "peep-205": { price: 80 },
  "peep-206": { price: 80 },
  "peep-207": { price: 80 },
};

// The pricier the part, the louder the effect: the avatar's tier is that of
// its most expensive part. 0 still, 1 aura, 2 spinning ring, 3 legend.
export const TIER_NAMES = ["", "Aura", "Cincin putar", "Legenda"];

// Legends do not all look alike: the character's number picks one of four.
export const LEGENDS = [
  { name: "Emas", colors: ["#f5c945", "#fff6cc", "#ff9f45", "#f7c9de", "#fff6cc", "#f5c945"], spark: "#f5c945" },
  { name: "Es", colors: ["#5cc8ff", "#ffffff", "#9fe8ff", "#3b82f6", "#ffffff", "#5cc8ff"], spark: "#5cc8ff" },
  { name: "Nebula", colors: ["#7b5cff", "#ff6ad5", "#241353", "#5ce1ff", "#ff6ad5", "#7b5cff"], spark: "#c58bff" },
  { name: "Magma", colors: ["#ff3d2e", "#ffb020", "#5a0f0a", "#ff7a1a", "#ffd34d", "#ff3d2e"], spark: "#ff5a2a" },
] as const;
// Shifted by one so peep-11, the first legend anyone sees, stays gold.
export const legendOf = (v?: string | null) => {
  const n = splitFx(v)[0].match(/^peep-(\d+)$/)?.[1];
  return n ? (Number(n) + 1) % LEGENDS.length : 0;
};
export const tierOfPrice = (price = 0) => (price >= 300 ? 3 : price >= 150 ? 2 : price >= 100 ? 1 : 0);
export const tierOf = (v?: string | null) => {
  const [base, fx] = splitFx(v);
  // A bought effect takes the place of the automatic ring.
  if (fx !== null || !AVATAR_RE.test(base) || base === "google") return 0;
  return Math.max(...partsOf(base).map((p) => tierOfPrice(PRICES[p]?.price)));
};

for (const s of SLOTS) for (const [first, last, price] of s.ranges) for (let i = first; i <= last; i++) PRICES[`${s.key}-${i}`] = { price };

EFFECTS.forEach((e, i) => (PRICES[`e-${i}`] = { price: e.price }));

export const isOpen = (part: string, owned: string[]) => !PRICES[part] || owned.includes(part);

// Why a part cannot be bought yet, or "" when it can.
export const blocker = (part: string, balance: number, badges: number) => {
  const p = PRICES[part];
  if (!p) return "";
  if (badges < (p.badge ?? 0)) return `perlu ${p.badge} badge dulu`;
  return balance < p.price ? `kurang ${p.price - balance} poin` : "";
};

export type Combo = [bg: number, face: number, acc: number];
export const parseAvatar = (v?: string | null): Combo => (v && /^[0-5]-[0-5]-[0-5]$/.test(v) ? (v.split("-").map(Number) as Combo) : [0, 0, 0]);

// A random built avatar out of the free and owned parts.
export const randomRakit = (owned: string[], rnd = Math.random) => {
  const any = <T,>(list: T[]) => list[Math.floor(rnd() * list.length)];
  const n: number[] = [];
  for (const s of SLOTS) n[s.at] = any(s.names.map((_, i) => i).filter((i) => isOpen(`${s.key}-${i}`, owned)));
  n[BG_AT] = Math.floor(rnd() * BACKGROUNDS.length);
  return toRakit(n);
};
