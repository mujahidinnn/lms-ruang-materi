// A learner's avatar is a short text: "bg-face-accessory" (drawn by
// components/profil/Avatar), "peep-N" (a character in public/peeps, made by
// scripts/peeps.mjs), "google", or empty. Nothing is uploaded.
// Window event that opens the avatar picker; detail: a part to try on.
export const OPEN_AVATAR = "rm:avatar";
export const PARTS = 6;
export const PEEPS = 42;
export const AVATAR_RE = /^(google|[0-5]-[0-5]-[0-5]|peep-([0-9]|[1-3][0-9]|4[01]))$/;
// A part: "row-index" (row 0 color, 1 face, 2 accessory) or a character.
export const PART_RE = /^([0-2]-[0-5]|peep-([0-9]|[1-3][0-9]|4[01]))$/;
export const peepSrc = (v?: string | null) => (v && /^peep-([0-9]|[1-3][0-9]|4[01])$/.test(v) ? `/peeps/${v.slice(5)}.svg` : null);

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
  "peep-18": { price: 60 },
  "peep-19": { price: 60 },
  "peep-20": { price: 60 },
  "peep-21": { price: 60 },
  "peep-22": { price: 60 },
  "peep-23": { price: 60 },
  "peep-24": { price: 80 },
  "peep-25": { price: 80 },
  "peep-26": { price: 80 },
  "peep-27": { price: 80 },
  "peep-28": { price: 100 },
  "peep-29": { price: 100 },
  "peep-30": { price: 100 },
  "peep-31": { price: 100 },
  "peep-32": { price: 100 },
  "peep-33": { price: 100 },
  "peep-34": { price: 100 },
  "peep-35": { price: 150 },
  "peep-36": { price: 150 },
  "peep-37": { price: 150 },
  "peep-38": { price: 200 },
  "peep-39": { price: 200 },
  "peep-40": { price: 300 },
  "peep-41": { price: 300 },
};

// The pricier the part, the louder the effect: the avatar's tier is that of
// its most expensive part. 0 still, 1 aura, 2 spinning ring, 3 legend.
export const TIER_NAMES = ["", "Aura", "Cincin putar", "Legenda"];
export const tierOfPrice = (price = 0) => (price >= 300 ? 3 : price >= 150 ? 2 : price >= 100 ? 1 : 0);
export const tierOf = (v?: string | null) => {
  if (!v || !AVATAR_RE.test(v) || v === "google") return 0;
  const parts = peepSrc(v) ? [v] : v.split("-").map((i, row) => `${row}-${i}`);
  return Math.max(...parts.map((p) => tierOfPrice(PRICES[p]?.price)));
};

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

export const randomAvatar = (owned: string[], rnd = Math.random): Combo =>
  [0, 1, 2].map((row) => {
    const open = Array.from({ length: PARTS }, (_, i) => i).filter((i) => isOpen(`${row}-${i}`, owned));
    return open[Math.floor(rnd() * open.length)];
  }) as Combo;
