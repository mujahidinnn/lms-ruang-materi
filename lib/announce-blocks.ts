// An announcement body for the dashboard modal. Paragraphs are split by blank
// lines; one that starts with an emoji heading line becomes a card, and a card
// whose last line is [Label](/path or https://...) gets a button.
export type Cta = { label: string; url: string };
export type Block = { icon: string; title: string; text: string; cta?: Cta } | { text: string };

export const CTA_LINE = /^\[([^\]\n]+)\]\(((?:https:\/\/|\/(?!\/))[^\s)]*)\)$/;

const HEADING = /^(\p{Extended_Pictographic}[\p{Extended_Pictographic}\p{Emoji_Modifier}️‍]*)\s+(.+)$/u;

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
      const card = { icon: m[1], title: m[2], text: (cta ? rest.slice(0, -1) : rest).join("\n") };
      return cta ? { ...card, cta: { label: cta[1], url: cta[2] } } : card;
    });
