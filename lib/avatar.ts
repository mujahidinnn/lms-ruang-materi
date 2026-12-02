// A learner's avatar is a short text: "bg-face-accessory" (drawn by
// components/profil/Avatar), "google", or empty. No files are stored.
export const PARTS = 6;
export const AVATAR_RE = /^(google|[0-5]-[0-5]-[0-5])$/;
export const PART_RE = /^[0-2]-[0-5]$/; // "row-index": row 0 color, 1 face, 2 accessory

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
};

export const isOpen = (row: number, i: number, owned: string[]) => !PRICES[`${row}-${i}`] || owned.includes(`${row}-${i}`);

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
    const open = Array.from({ length: PARTS }, (_, i) => i).filter((i) => isOpen(row, i, owned));
    return open[Math.floor(rnd() * open.length)];
  }) as Combo;
