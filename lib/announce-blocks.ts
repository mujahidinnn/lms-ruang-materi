// An announcement body for the dashboard modal. Paragraphs are split by blank
// lines; one that starts with an emoji heading line becomes a card.
export type Block = { icon: string; title: string; text: string } | { text: string };

const HEADING = /^(\p{Extended_Pictographic}[\p{Extended_Pictographic}\p{Emoji_Modifier}️‍]*)\s+(.+)$/u;

export const announceBlocks = (body: string): Block[] =>
  body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const [first, ...rest] = p.split("\n");
      const m = first.match(HEADING);
      return m && rest.length ? { icon: m[1], title: m[2], text: rest.join("\n") } : { text: p };
    });
