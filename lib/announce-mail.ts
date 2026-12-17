import { announceBlocks, CTA_LINE, ICON_NAMES } from "@/lib/announce-blocks";
import { emailLayout } from "@/lib/email-layout.mjs";
import { SITE_URL } from "@/lib/site";

const FROM = "Ruang Materi <noreply@ruang-materi.my.id>";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const absolute = (path: string) => (path.startsWith("/") ? SITE_URL + path : path);
const TONES = ["#c8de96", "#ece4b0", "#f2d2c8", "#e2ecc9"];

const lines = (text: string) =>
  text
    .split("\n")
    .map((line) => {
      const m = line.match(CTA_LINE);
      return m ? `<a href="${esc(absolute(m[2]))}" style="color:#46681c;font-weight:700;">${esc(m[1])}</a>` : esc(line);
    })
    .join("<br>");

// Same layout as the auth emails (lib/email-layout.mjs), with the dashboard
// modal's cards: see announceBlocks for the body format.
export function announcementHtml({ title, body, link, chip = "Pengumuman", footnote }: { title: string; body: string; link?: string | null; chip?: string; footnote?: string }) {
  const blocks = announceBlocks(body);
  const first = blocks.findIndex((b) => "icon" in b);
  const lead = blocks.slice(0, first < 0 ? blocks.length : first);
  const P = '<p style="margin:12px 0 0 0;font-size:16px;line-height:1.65;color:#3a3b35;">';
  let card = 0;
  const extra = blocks
    .slice(lead.length)
    .map((b) => {
      if (!("icon" in b)) return `${P}${lines(b.text)}</p>`;
      // Old emoji headings have no sticker image; the emoji stays in the title.
      const named = (ICON_NAMES as readonly string[]).includes(b.icon);
      const icon = named ? `<td width="60" valign="middle"><img src="${SITE_URL}/email/ic-${b.icon}.png" width="48" height="48" alt="" style="display:block;border:0;"></td>` : "";
      const button = b.cta
        ? `<p style="margin:14px 0 0 0;"><a href="${esc(absolute(b.cta.url))}" style="display:inline-block;background:#ffffff;color:#0f100d;border:2px solid #0f100d;border-radius:999px;padding:9px 18px;font-size:14px;font-weight:800;text-decoration:none;">${esc(b.cta.label)} &#8594;</a></p>`
        : "";
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;"><tr><td style="background:${TONES[card++ % TONES.length]};border-radius:18px;padding:18px;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>${icon}<td valign="middle" style="font-size:17px;line-height:1.3;font-weight:800;color:#0f100d;">${named ? "" : `${esc(b.icon)} `}${esc(b.title)}</td></tr></table>
<p style="margin:10px 0 0 0;font-size:15px;line-height:1.6;color:#23241f;">${lines(b.text)}</p>${button}
</td></tr></table>`;
    })
    .join("");
  return emailLayout({
    site: SITE_URL,
    title: esc(title),
    intro: lead.map((b) => lines(b.text)).join(`</p>${P}`),
    chip,
    extra,
    banner: true,
    button: link ? { label: "Buka di Ruang Materi", url: esc(absolute(link)) } : undefined,
    footnote: footnote ?? `Kamu menerima email ini karena punya akun Ruang Materi. Matikan email pengumuman kapan saja di <a href="${SITE_URL}/profil" style="color:#46681c;">pengaturan profil</a>.`,
  });
}

// Resend's batch endpoint sends one separate email per item (recipients never
// see each other), up to 100 per call. ponytail: sequential chunks with a
// pause for Resend's 2 requests per second; a queue if lists grow past a few
// hundred, since this runs inside one request.
export async function sendEmails(to: string[], subject: string, html: string): Promise<{ sent: number; failed: number; quota?: string }> {
  const key = process.env.RESEND_API_KEY ?? import.meta.env.RESEND_API_KEY; // astro dev only fills import.meta.env
  if (!key) throw new Error("RESEND_API_KEY belum diatur di server.");
  let sent = 0;
  let failed = 0;
  let quota: string | undefined;
  for (let i = 0; i < to.length; i += 100) {
    const chunk = to.slice(i, i + 100);
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(chunk.map((address) => ({ from: FROM, to: [address], subject, html }))),
    });
    // Resend reports emails used today on every response (free plan: 100/day).
    quota = res.headers.get("x-resend-daily-quota") ?? quota;
    if (res.ok) sent += chunk.length;
    else failed += chunk.length;
    if (i + 100 < to.length) await new Promise((r) => setTimeout(r, 600));
  }
  return { sent, failed, quota };
}
