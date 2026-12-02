"use client";

import { Dices, Lock, Pencil, Sparkles, Star, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import ActionForm from "@/components/admin/ActionForm";
import { primaryButton, secondaryButton } from "@/components/ui/styles";
import { blocker, isOpen, OPEN_AVATAR, PEEPS, POINTS, PRICES, randomRakit, TIER_NAMES, tierOfPrice } from "@/lib/avatar";
import { rpc } from "@/lib/rpc";
import { BACKGROUNDS, parseRakit, SLOTS, toRakit } from "@/lib/avatar-parts";
import Avatar from "./Avatar";

// Cheapest first, so the free characters lead.
const PEEP_ORDER = Array.from({ length: PEEPS }, (_, i) => `peep-${i}`).sort((a, b) => (PRICES[a]?.price ?? 0) - (PRICES[b]?.price ?? 0));
const grid = "grid max-h-52 auto-rows-max grid-cols-5 gap-2 overflow-y-auto p-1.5";
const choice = "relative grid aspect-square min-h-11 cursor-pointer place-items-center rounded-xl border-2 border-transparent bg-zinc-800 aria-pressed:border-accent focus-visible:outline-2 focus-visible:outline-accent";

type Props = { saved: string; photo: string | null; balance: number; badges: number; owned: string[] };

// saved: what the database holds ("" when never chosen).
export default function AvatarPicker({ saved, photo, badges, ...start }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  // value: what Simpan stores. Starts at what is saved.
  const [value, setValue] = useState(saved || "peep-0");
  const [touched, setTouched] = useState(false);
  // The builder keeps its own parts while the learner looks at characters.
  const [built, setBuilt] = useState(parseRakit(saved) ?? [0, 0, 0, 0, 0, 0]);
  // Kept here after a purchase, so the dialog stays open.
  const [wallet, setWallet] = useState({ balance: start.balance, owned: start.owned });
  const [trying, setTrying] = useState<string | null>(null); // a locked part
  const [tab, setTab] = useState<"karakter" | "rakit">(parseRakit(saved) ? "rakit" : "karakter");
  const [slot, setSlot] = useState(0); // builder row; SLOTS.length is the background
  const [error, setError] = useState("");
  const [buying, setBuying] = useState(false);
  // Never chosen: the learner sees their Google photo; others see the default
  // face until the photo is picked and saved.
  const shown = saved === "google" || (!saved && photo) ? photo : saved;
  const withPart = (part: string) => {
    const [key, i] = part.split("-");
    return built.map((v, s) => (SLOTS[s]?.key === key || (key === "w" && s === SLOTS.length) ? Number(i) : v));
  };
  const asValue = (part: string) => (part.startsWith("peep-") ? part : toRakit(withPart(part)));
  const current = trying ? asValue(trying) : touched || saved ? value : (shown ?? value);
  const preview = current === "google" ? photo : current;
  const why = trying ? blocker(trying, wallet.balance, badges) : "";
  const nameOf = (part: string) => {
    const [key, i] = part.split("-");
    const label = key === "peep" ? "Karakter" : key === "w" ? "Warna" : SLOTS.find((s) => s.key === key)!.label;
    return `${label} ${Number(i) + 1}`;
  };

  const choose = (next: string) => {
    setTouched(true);
    setTrying(null);
    setValue(next);
    const parts = parseRakit(next);
    if (parts) setBuilt(parts);
  };
  const wear = (part: string) => choose(asValue(part));
  const pick = (part: string) => {
    setError("");
    setTab(part.startsWith("peep-") ? "karakter" : "rakit");
    if (!isOpen(part, wallet.owned)) return setTrying(part);
    wear(part);
  };

  async function buy(part: string) {
    setBuying(true);
    setError("");
    try {
      const res = await rpc("beliBagianAvatar")(part);
      if (res.error !== undefined) return setError(res.error);
      setWallet({ balance: res.balance, owned: [...wallet.owned, part] });
      wear(part);
    } catch {
      setError("Gagal membuka. Coba lagi.");
    } finally {
      setBuying(false);
    }
  }

  // Other parts of the page open the dialog, optionally trying on a part.
  const open = useRef<(part?: string) => void>(() => {});
  useEffect(() => {
    open.current = (part) => {
      dialog.current?.showModal();
      if (part) pick(part);
    };
  });
  useEffect(() => {
    const onOpen = (e: Event) => open.current((e as CustomEvent<string | undefined>).detail);
    window.addEventListener(OPEN_AVATAR, onOpen);
    return () => window.removeEventListener(OPEN_AVATAR, onOpen);
  }, []);

  // One tile in a row of parts or characters.
  const option = (part: string, active: boolean, art: ReactNode) => {
    const locked = !isOpen(part, wallet.owned);
    const price = PRICES[part]?.price;
    return (
      <button key={part} type="button" aria-pressed={trying ? trying === part : active} aria-label={locked ? `${nameOf(part)}, terkunci, ${price} poin` : nameOf(part)} data-tip={nameOf(part)} onClick={() => pick(part)} className={choice}>
        {art}
        {!!tierOfPrice(price) && <span aria-hidden className="absolute -top-1 -left-1 grid size-4 place-items-center rounded-full bg-matcha-300 text-noir"><Sparkles className="size-2.5" /></span>}
        {locked && <span aria-hidden className="absolute -right-1 -bottom-1 inline-flex items-center gap-0.5 rounded-full bg-noir px-1.5 text-[10px] font-bold tabular-nums text-on-noir"><Lock className="size-2.5" />{price}</span>}
      </button>
    );
  };

  return (
    <>
      <button type="button" aria-label="Ubah avatar" onClick={() => dialog.current?.showModal()} className="relative shrink-0 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-matcha-300">
        <Avatar value={shown} className="size-24 sm:size-28" />
        <span aria-hidden className="absolute right-0 bottom-0 grid size-9 place-items-center rounded-full border-2 border-noir bg-matcha-300 text-noir"><Pencil className="size-4" /></span>
      </button>
      <dialog ref={dialog} aria-labelledby="avatar-judul" onClose={() => setTrying(null)} onClick={(e) => e.target === dialog.current && dialog.current?.close()} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border-2 border-noir bg-zinc-900 p-0 text-zinc-50 shadow-hard-lg backdrop:bg-black/50">
        <ActionForm action="simpanAvatar" className="grid max-h-[90dvh] gap-4 overflow-y-auto p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="avatar-judul" className="mr-auto text-xl font-bold">Avatar kamu</h2>
            <p className="inline-flex items-center gap-1.5 rounded-full border-2 border-noir bg-matcha-300 px-3 py-1 text-sm font-bold tabular-nums text-noir"><Star aria-hidden className="size-4 fill-current" />{wallet.balance} poin</p>
            <button type="button" aria-label="Tutup" onClick={() => dialog.current?.close()} className="grid size-11 cursor-pointer place-items-center rounded-full bg-zinc-800 hover:bg-zinc-700"><X aria-hidden className="size-4" /></button>
          </div>
          <Avatar value={preview} className="mx-auto my-2 size-32" />
          <input type="hidden" name="avatar" value={value} />
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => { setTab("rakit"); choose(randomRakit(wallet.owned)); }} className={secondaryButton}><Dices aria-hidden className="size-4" />Acak</button>
            {photo && <button type="button" aria-pressed={value === "google"} onClick={() => choose("google")} className={`${secondaryButton} aria-pressed:ring-2 aria-pressed:ring-accent`}>Pakai foto Google</button>}
          </div>
          <div role="group" aria-label="Jenis avatar" className="grid grid-cols-2 rounded-full border-2 border-noir p-1 text-sm font-bold">
            {([["karakter", "Karakter"], ["rakit", "Rakit sendiri"]] as const).map(([id, label]) => (
              <button key={id} type="button" aria-pressed={tab === id} onClick={() => { setTab(id); setTrying(null); if (id === "rakit") choose(toRakit(built)); }} className="min-h-10 cursor-pointer rounded-full aria-pressed:bg-noir aria-pressed:text-on-noir">{label}</button>
            ))}
          </div>
          {tab === "karakter" ? (
            <div className={grid}>
              {PEEP_ORDER.map((id) => option(id, value === id, <Avatar value={id} fx={false} className="size-full" />))}
            </div>
          ) : (
            <div className="grid gap-2">
              <div role="group" aria-label="Bagian yang dirakit" className="flex gap-1.5 overflow-x-auto pb-1 text-xs font-bold">
                {[...SLOTS.map((s) => s.label), "Warna"].map((label, i) => (
                  <button key={label} type="button" aria-pressed={slot === i} onClick={() => { setSlot(i); setTrying(null); }} className="min-h-9 shrink-0 cursor-pointer rounded-full bg-zinc-800 px-3 aria-pressed:bg-noir aria-pressed:text-on-noir">{label}</button>
                ))}
              </div>
              <div className={grid}>
                {slot === SLOTS.length
                  ? BACKGROUNDS.map((color, i) => option(`w-${i}`, built[slot] === i, <span className="size-8 rounded-full border-2 border-noir" style={{ background: color }} />))
                  : // Tiles change one part of a fixed base, so each picture is drawn once and cached.
                    SLOTS[slot].names.map((_, i) => option(`${SLOTS[slot].key}-${i}`, built[slot] === i, <Avatar value={toRakit([0, 0, 0, 0, 0, 0].map((v, s) => (s === slot ? i : v)))} fx={false} className="size-full" />))}
              </div>
            </div>
          )}
          <div aria-live="polite" className="text-sm text-zinc-400">
            {trying ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p>{nameOf(trying)} terkunci{why && `, ${why}`}.{!!tierOfPrice(PRICES[trying].price) && ` Efek: ${TIER_NAMES[tierOfPrice(PRICES[trying].price)]}.`}</p>
                <button type="button" disabled={!!why || buying} onClick={() => buy(trying)} className={`${primaryButton} disabled:cursor-not-allowed disabled:opacity-50`}>Buka seharga {PRICES[trying].price} poin</button>
              </div>
            ) : (
              <p>Poin didapat dari bab selesai ({POINTS.bab}), ujian akhir lulus ({POINTS.ujian}), dan badge ({POINTS.badge}).</p>
            )}
            {error && <p className="text-red-500">{error}</p>}
          </div>
          <button disabled={!!trying} className={`${primaryButton} justify-center disabled:cursor-not-allowed disabled:opacity-50`}>Simpan avatar</button>
        </ActionForm>
      </dialog>
    </>
  );
}
