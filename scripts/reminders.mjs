// Emails students who stopped midway (rules in reminder_candidates()).
// Dry run unless --send. Logs counts only: Actions logs must not hold
// names or addresses.
import { emailLayout } from "../lib/email-layout.mjs";

const SITE = "https://ruang-materi.mujahidin.my.id";
// ponytail: fixed daily cap, Resend free is 100/day shared with auth mail.
const LIMIT = 20;
const send = process.argv.includes("--send");
const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const resend = process.env.RESEND_API_KEY;
if (send && !resend) {
  console.log("RESEND_API_KEY belum diatur, tidak ada yang dikirim.");
  process.exit(0);
}

async function db(path, method, body) {
  const res = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`database ${res.status}: ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const rows = await db("rpc/reminder_candidates", "POST", { p_limit: LIMIT });
console.log(`${rows.length} murid perlu diingatkan.`);
if (!send || !rows.length) process.exit(0);

const mails = rows.map((r) => ({
  from: "Ruang Materi <noreply@ruang-materi.mujahidin.my.id>",
  to: [r.email],
  subject: `Tinggal ${r.remaining} bab lagi di ${r.topic_title}`,
  html: emailLayout({
    site: SITE,
    chip: "Pengingat belajar",
    title: esc(r.name?.trim() ? `Lanjut lagi, ${r.name.trim()}` : "Lanjut lagi"),
    intro: `Bab berikutnya di kelas ${esc(r.topic_title)}: <b>${esc(r.chapter_title)}</b>.`,
    button: { label: "Lanjutkan", url: `${SITE}/belajar/${r.topic_slug}/${r.chapter_slug}` },
    footnote: `Pengingat ini dikirim sekali saat kamu lama tidak belajar. Matikan kapan saja di <a href="${SITE}/profil" style="color:#46681c;">pengaturan profil</a>.`,
  }),
}));
const res = await fetch("https://api.resend.com/emails/batch", {
  method: "POST",
  headers: { Authorization: `Bearer ${resend}`, "Content-Type": "application/json" },
  body: JSON.stringify(mails),
});
if (!res.ok) throw new Error(`Resend ${res.status}`);
await db(`profiles?user_id=in.(${rows.map((r) => r.user_id).join(",")})`, "PATCH", { reminded_at: new Date().toISOString() });
console.log(`${mails.length} email terkirim.`);
