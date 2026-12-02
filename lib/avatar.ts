// A learner's avatar is a short text: "bg-face-accessory" (drawn by
// components/profil/Avatar), "google", or empty. No files are stored.
export const PARTS = 6;
export const AVATAR_RE = /^(google|[0-5]-[0-5]-[0-5])$/;

// The only remote photo ever shown or fetched: Google's image host.
export const googlePhoto = (v?: string | null) => (v && /^https:\/\/lh[0-9]\.googleusercontent\.com\//.test(v) ? v : null);

// What a learner has earned: chapters done, final exams passed, badges.
export type Earned = { bab: number; ujian: number; badge: number };

// Locked parts by "row-index" (row 0 color, 1 face, 2 accessory). The
// avatar_locks trigger enforces the same table; avatar.test.ts compares them.
export const LOCKS: Record<string, Partial<Earned>> = {
  "0-3": { bab: 5 },
  "0-4": { bab: 10 },
  "0-5": { ujian: 1 },
  "1-3": { bab: 3 },
  "1-4": { bab: 15 },
  "1-5": { ujian: 2 },
  "2-2": { bab: 1 },
  "2-3": { bab: 10 },
  "2-4": { bab: 20, ujian: 1 },
  "2-5": { badge: 1 },
};

export const unlocked = (row: number, i: number, e: Earned) => {
  const need = LOCKS[`${row}-${i}`];
  return !need || (e.bab >= (need.bab ?? 0) && e.ujian >= (need.ujian ?? 0) && e.badge >= (need.badge ?? 0));
};

export const needText = (row: number, i: number) => {
  const { bab, ujian, badge } = LOCKS[`${row}-${i}`] ?? {};
  return [bab && `selesaikan ${bab} bab`, ujian && `lulus ${ujian} ujian akhir`, badge && `dapat ${badge} badge`].filter(Boolean).join(" dan ");
};

export type Combo = [bg: number, face: number, acc: number];
export const parseAvatar = (v?: string | null): Combo => (v && /^[0-5]-[0-5]-[0-5]$/.test(v) ? (v.split("-").map(Number) as Combo) : [0, 0, 0]);

export const randomAvatar = (e: Earned, rnd = Math.random): Combo =>
  [0, 1, 2].map((row) => {
    const open = Array.from({ length: PARTS }, (_, i) => i).filter((i) => unlocked(row, i, e));
    return open[Math.floor(rnd() * open.length)];
  }) as Combo;
