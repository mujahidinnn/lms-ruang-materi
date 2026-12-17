// Renders the announcement card icons (ICON_NAMES in lib/announce-blocks.ts) as
// PNG stickers for email, which cannot draw SVG. Run: node scripts/email-icons.mjs
import { Bot, Coffee, FlaskConical, FolderOpen, Laptop, Map, Network, Plus, Server, Share2, Star, Target, UserRound } from "lucide-react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { chromium } from "playwright";

const ICONS = { map: Map, laptop: Laptop, avatar: UserRound, bintang: Star, bagikan: Share2, kopi: Coffee, bot: Bot, lab: FlaskConical, server: Server, target: Target, folder: FolderOpen, jaringan: Network, plus: Plus };
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const page = await browser.newPage({ viewport: { width: 48, height: 48 }, deviceScaleFactor: 2 });
for (const [name, Icon] of Object.entries(ICONS)) {
  const svg = renderToStaticMarkup(createElement(Icon, { size: 20, color: "#0f100d" }));
  await page.setContent(`<body style="margin:0;width:48px;height:48px;display:grid;place-items:center"><div style="width:40px;height:40px;box-sizing:border-box;border:2px solid #0f100d;border-radius:12px;background:#fff;box-shadow:3px 3px 0 #0f100d;display:grid;place-items:center;transform:rotate(-3deg)">${svg}</div></body>`);
  await page.screenshot({ path: `public/email/ic-${name}.png`, omitBackground: true });
}
await browser.close();
