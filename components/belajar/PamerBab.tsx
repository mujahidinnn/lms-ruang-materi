"use client";

import { useEffect, useState } from "react";
import AvatarPicker from "@/components/profil/AvatarPicker";
import ShareProfile from "@/components/profil/ShareProfile";
import { shownAvatar } from "@/lib/avatar-fx";
import { SITE_URL } from "@/lib/site";
import { createClient } from "@/lib/supabase/client";

type Props = { chapterId: string; chapterTitle: string; topicTitle: string; topicSlug: string; chapterIds: string[] };
type Me = { name: string; saved: string; photo: string | null; balance: number; badges: number; owned: string[]; done: number };

// Shown under a finished chapter: a share card with the learner's avatar, the
// chapter and the class. Guests and unfinished chapters render nothing.
export default function PamerBab({ chapterId, chapterTitle, topicTitle, topicSlug, chapterIds }: Props) {
  const [me, setMe] = useState<Me | null>(null);
  const ids = chapterIds.join(",");

  useEffect(() => {
    const db = createClient();
    let gone = false;
    async function read() {
      const uid = (await db.auth.getSession()).data.session?.user.id;
      if (!uid) return;
      const { data: rows } = await db.from("chapter_progress").select("chapter_id").eq("user_id", uid).in("chapter_id", ids.split(","));
      if (!rows?.some((r) => r.chapter_id === chapterId)) return;
      const [{ data: p }, { data: balance }, { data: parts }, { count }, { data: who }] = await Promise.all([
        db.from("profiles").select("display_name, avatar").eq("user_id", uid).single(),
        db.rpc("avatar_balance"),
        db.from("avatar_parts").select("part").eq("user_id", uid),
        db.from("badges").select("track_id", { count: "exact", head: true }).eq("user_id", uid),
        db.auth.getUserIdentities(),
      ]);
      if (gone) return;
      setMe({
        name: p?.display_name?.trim() || "Tanpa nama",
        saved: p?.avatar ?? "",
        photo: (who?.identities.find((i) => i.provider === "google")?.identity_data?.avatar_url as string | undefined) ?? null,
        balance: (balance as number | null) ?? 0,
        badges: count ?? 0,
        owned: (parts ?? []).map((x) => x.part as string),
        done: rows.length,
      });
    }
    read();
    // ChapterQuiz announces a chapter finished during this visit.
    window.addEventListener("bab-selesai", read);
    return () => {
      gone = true;
      window.removeEventListener("bab-selesai", read);
    };
  }, [chapterId, ids]);

  if (!me) return null;
  return (
    <section aria-labelledby="pamer-bab" className="mt-6 grid gap-4 rounded-2xl bg-zinc-900 p-5 shadow-soft sm:p-8">
      <div className="flex items-center gap-4">
        <AvatarPicker key={me.saved + me.balance} saved={me.saved} photo={me.photo} balance={me.balance} badges={me.badges} owned={me.owned} />
        <div>
          <h2 id="pamer-bab" className="text-xl font-bold tracking-tight">Pamerkan bab yang baru selesai</h2>
          <p className="text-sm text-zinc-400">Ketuk avatarnya untuk mengatur tampilanmu. Nama diubah di <a href="/profil" className="text-accent underline">Profil</a>.</p>
        </div>
      </div>
      <ShareProfile
        name={me.name}
        avatar={shownAvatar(me.saved, me.photo)}
        balance={me.balance}
        url={`${SITE_URL}/belajar/${topicSlug}`}
        lesson={{ chapter: chapterTitle, topic: topicTitle, done: me.done, total: chapterIds.length }}
      />
    </section>
  );
}
