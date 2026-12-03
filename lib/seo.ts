import { SITE_URL } from "./site";

// Cut at a word boundary, for meta descriptions.
export function clip(text: string, max = 155): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,.;:]$/, "")}…`;
}

// A chapter's meta description: its prose paragraphs, without headings,
// lists (the "Tujuan" bullets), code, tables, quotes or images.
export function excerpt(markdown: string): string {
  const prose = markdown
    .replace(/^\s*(```|~~~)[\s\S]*?^\s*\1.*$/gm, "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p && !/^([#>|<!]|[-*+] |\d+\. )/.test(p))
    .join(" ")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*]/g, "")
    .replace(/\s+/g, " ");
  return clip(prose);
}

// BreadcrumbList from [name, path] pairs, the landing page first.
export const breadcrumbs = (...trail: [string, string][]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [["Beranda", "/"], ...trail].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: new URL(path, SITE_URL).href })),
});
