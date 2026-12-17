import { ArrowRight, Bot, Coffee, FlaskConical, FolderOpen, Laptop, Map, Megaphone, Network, Plus, Server, Share2, Sparkles, Star, Target, UserRound, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { primaryButton, secondaryButton } from "@/components/ui/styles";
import { announceBlocks, type IconName } from "@/lib/announce-blocks";

type Notice = { id: string; title: string; body: string; link_url: string | null };

const TONES = ["bg-tile-mint", "bg-tile-peach", "bg-tile-butter", "bg-tile-pink"];
const SPARK = "M0-10C1-3 3-1 10 0C3 1 1 3 0 10C-1 3-3 1-10 0C-3-1-1-3 0-10Z";
const NAMED: Record<IconName, typeof Sparkles> = { map: Map, laptop: Laptop, avatar: UserRound, bintang: Star, bagikan: Share2, kopi: Coffee, bot: Bot, lab: FlaskConical, server: Server, target: Target, folder: FolderOpen, jaringan: Network, plus: Plus };
// Announcements stored with an emoji heading. The heading only picks the icon.
const ICONS: Record<string, typeof Sparkles> = { ...NAMED, "🗺": Map, "💻": Laptop, "🧑‍🎨": UserRound, "⭐": Star, "📣": Share2, "☕": Coffee };

function Modal({ notice, onClose }: { notice: Notice; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  const close = () => ref.current?.close();
  let card = 0;

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && close()} aria-labelledby="pengumuman-judul" className="pengumuman m-auto max-h-none w-[min(52rem,calc(100vw-1.5rem))] overflow-hidden rounded-3xl border-2 border-noir bg-zinc-900 p-0 text-zinc-50 shadow-hard-lg backdrop:bg-black/60 backdrop:backdrop-blur-sm">
      <div className="flex max-h-[94dvh] flex-col">
        <div className="relative shrink-0 overflow-hidden border-b-2 border-noir bg-matcha-300 px-5 pt-5 pb-6 text-noir sm:px-8">
          <svg aria-hidden="true" viewBox="0 0 200 120" className="pointer-events-none absolute top-0 right-0 h-full w-48 fill-noir">
            <path className="kilau" transform="translate(150 66)" d={SPARK} />
            <path className="kilau [animation-delay:.7s]" transform="translate(112 30) scale(.6)" d={SPARK} />
            <path className="kilau [animation-delay:1.4s]" transform="translate(178 104) scale(.8)" d={SPARK} />
          </svg>
          <div className="relative flex items-start justify-between gap-3">
            <span className="inline-flex -rotate-3 items-center gap-2 rounded-full border-2 border-noir bg-noir px-3 py-1 text-sm font-bold text-matcha-300"><Megaphone aria-hidden className="size-4" />Pengumuman</span>
            <button type="button" onClick={close} aria-label="Tutup pengumuman" className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-noir bg-white text-noir hover:bg-matcha-50 focus-visible:outline-2 focus-visible:outline-noir"><X aria-hidden className="size-4" /></button>
          </div>
          <h2 id="pengumuman-judul" className="relative mt-3 max-w-[30ch] text-2xl leading-tight font-extrabold text-balance sm:text-3xl">{notice.title}</h2>
        </div>

        <div className="grid gap-3 overflow-y-auto p-4 sm:grid-cols-2 sm:p-6">
          {announceBlocks(notice.body).map((b, i) => {
            if (!("icon" in b)) return <p key={i} className="leading-relaxed whitespace-pre-line text-zinc-300 sm:col-span-2">{b.text}</p>;
            const Icon = ICONS[b.icon.replace("️", "")] ?? Sparkles;
            return (
              <div key={i} className={`flex flex-col items-start gap-2 rounded-2xl p-4 sm:p-5 ${TONES[card++ % TONES.length]}`}>
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="grid size-11 shrink-0 -rotate-3 place-items-center rounded-xl border-2 border-noir bg-white text-noir shadow-[3px_3px_0_var(--noir)]"><Icon className="size-5" /></span>
                  <h3 className="leading-snug font-bold">{b.title}</h3>
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-line text-zinc-300">{b.text}</p>
                {b.cta && (
                  <a href={b.cta.url} onClick={close} target={b.cta.url.startsWith("/") ? undefined : "_blank"} rel="noopener" className="mt-auto inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-noir bg-white px-4 text-sm font-bold text-noir hover:bg-matcha-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noir">
                    {b.cta.label}<ArrowRight aria-hidden className="size-4" />
                  </a>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t-2 border-zinc-800 p-4 sm:px-6">
          <button type="button" onClick={close} className={secondaryButton}>{notice.link_url ? "Nanti saja" : "Mengerti"}</button>
          {notice.link_url && <a href={notice.link_url} onClick={close} className={primaryButton}>Coba sekarang</a>}
        </div>
      </div>
    </dialog>
  );
}

export function show(notice: Notice, onSeen: () => void) {
  if (document.querySelector("dialog.pengumuman")) return;
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  const onClose = () => {
    onSeen();
    root.unmount();
    host.remove();
  };
  root.render(<Modal notice={notice} onClose={onClose} />);
}
