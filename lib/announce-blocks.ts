// An announcement body for the dashboard modal. Paragraphs are split by blank
// lines; one that starts with a ":name: Title" line becomes a card, and a card
// whose last line is [Label](/path or https://...) gets a button.
export type Cta = { label: string; url: string };
export type Block = { icon: string; title: string; text: string; cta?: Cta } | { text: string };

export const CTA_LINE = /^\[([^\]\n]+)\]\(((?:https:\/\/|\/(?!\/))[^\s)]*)\)$/;

// Card icons an admin can write as ":name:"; PengumumanModal draws them.
export const ICON_NAMES = ["map", "laptop", "avatar", "bintang", "bagikan", "kopi", "bot", "lab", "server", "target", "folder", "jaringan", "plus"] as const;
export type IconName = (typeof ICON_NAMES)[number];

export const ICON_PREFIX = /^:([a-z-]+):\s+/;
// An emoji instead of a name is how announcements were written before.
const HEADING = /^(?::([a-z-]+):|(\p{Extended_Pictographic}[\p{Extended_Pictographic}\p{Emoji_Modifier}️‍]*))\s+(.+)$/u;

// Card headings whose :name: is not a known icon, to reject before sending.
export const unknownIcons = (body: string) =>
  body
    .split(/\n\s*\n/)
    .map((p) => p.trim().match(ICON_PREFIX)?.[1])
    .filter((n): n is string => !!n && !(ICON_NAMES as readonly string[]).includes(n));

export const announceBlocks = (body: string): Block[] =>
  body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const [first, ...rest] = p.split("\n");
      const m = first.match(HEADING);
      if (!m || !rest.length) return { text: p };
      const cta = rest.length > 1 ? rest[rest.length - 1].match(CTA_LINE) : null;
      const card = { icon: m[1] ?? m[2], title: m[3], text: (cta ? rest.slice(0, -1) : rest).join("\n") };
      return cta ? { ...card, cta: { label: cta[1], url: cta[2] } } : card;
    });
