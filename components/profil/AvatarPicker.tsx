"use client";

import { Dices, Lock, Pencil, Sparkles, Star, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import ActionForm from "@/components/admin/ActionForm";
import { primaryButton, secondaryButton } from "@/components/ui/styles";
import { blocker, legendOf, LEGENDS, isOpen, OPEN_AVATAR, PEEPS, POINTS, PRICES, randomRakit, TIER_NAMES, tierOfPrice } from "@/lib/avatar";
import { rpc } from "@/lib/rpc";
import { EFFECTS, shownAvatar, splitFx, withFx } from "@/lib/avatar-fx";
import { BACKGROUNDS, BG_AT, parseRakit, SLOTS, toRakit } from "@/lib/avatar-parts";
import Avatar from "./Avatar";

// Cheapest first, so the free characters lead.
const PEEP_ORDER = Array.from({ length: PEEPS }, (_, i) => `peep-${i}`).sort((a, b) => (PRICES[a]?.price ?? 0) - (PRICES[b]?.price ?? 0));
const grid = "grid max-h-52 auto-rows-max grid-cols-5 gap-2 md:max-h-[min(26rem,48dvh)] md:grid-cols-6 overflow-y-auto p-1.5";
const choice = "relative grid aspect-square min-h-11 cursor-pointer place-items-center rounded-xl border-2 border-transparent bg-zinc-800 aria-pressed:border-accent focus-visible:outline-2 focus-visible:outline-accent";

type Props = { saved: string; photo: string | null; balance: number; badges: number; owned: string[] };

// saved: what the database holds ("" when never chosen).
export default function AvatarPicker({ saved, photo, badges, ...start }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  // value: what Simpan stores. Starts at what is saved.
  const [savedBase, savedFx] = splitFx(saved);
  const [value, setValue] = useState(savedBase || "peep-0");
  const [fx, setFx] = useState(savedFx);
  const [touched, setTouched] = useState(false);
  // The builder keeps its own parts while the learner looks at characters.
  const [built, setBuilt] = useState(parseRakit(savedBase) ?? [0, 0, 0, 0, 0, 0, 0]);
  // Kept here after a purchase, so the dialog stays open.
  const [wallet, setWallet] = useState({ balance: start.balance, owned: start.owned });
  const [trying, setTrying] = useState<string | null>(null); // a locked part
  const [tab, setTab] = useState<"karakter" | "rakit" | "efek">(parseRakit(savedBase) ? "rakit" : "karakter");
  const [slot, setSlot] = useState(0); // builder row; SLOTS.length is the background
  const [error, setError] = useState("");
  const [buying, setBuying] = useState(false);
  // Never chosen: the learner sees their Google photo; others see the default
  // face until the photo is picked and saved.
  const shown = shownAvatar(saved, photo);
  const withPart = (part: string) => {
    const [key, i] = part.split("-");
    const at = key === "w" ? BG_AT : SLOTS.find((s) => s.key === key)?.at;
    return built.map((v, s) => (s === at ? Number(i) : v));
  };
  const asValue = (part: string) => (part.startsWith("peep-") ? part : toRakit(withPart(part)));
  const tryingFx = trying?.startsWith("e-") ? Number(trying.slice(2)) : null;
  const current = trying && tryingFx === null ? asValue(trying) : touched || saved ? value : photo ? "google" : value;
  const preview = shownAvatar(withFx(current, tryingFx ?? fx), photo);
  const why = trying ? blocker(trying, wallet.balance, badges) : "";
  const nameOf = (part: string) => {
    const [key, i] = part.split("-");
    if (key === "e") return `Efek ${EFFECTS[Number(i)].name}`;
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
  const wearFx = (next: number | null) => {
    // Picking an effect keeps whatever face is showing.
    if (!touched && !saved && photo) setValue("google");
    setTouched(true);
    setTrying(null);
    setFx(next);
  };
  const wear = (part: string) => (part.startsWith("e-") ? wearFx(Number(part.slice(2))) : choose(asValue(part)));
  const pick = (part: string) => {
    setError("");
    setTab(part.startsWith("e-") ? "efek" : part.startsWith("peep-") ? "karakter" : "rakit");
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
        {!part.startsWith("e-") && !!tierOfPrice(price) && <span aria-hidden className="absolute -top-1 -left-1 grid size-4 place-items-center rounded-full bg-matcha-300 text-noir"><Sparkles className="size-2.5" /></span>}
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
      <dialog ref={dialog} aria-labelledby="avatar-judul" onClose={() => setTrying(null)} onClick={(e) => e.target === dialog.current && dialog.current?.close()} className="m-auto w-[min(28rem,calc(100vw-2rem))] md:w-[min(56rem,calc(100vw-2rem))] rounded-2xl border-2 border-noir bg-zinc-900 p-0 text-zinc-50 shadow-hard-lg backdrop:bg-black/50">
        <ActionForm action="simpanAvatar" className="grid max-h-[90dvh] gap-4 overflow-y-auto p-5 md:grid-cols-[18rem_minmax(0,1fr)] md:gap-x-6 md:p-7">
          <div className="flex items-center justify-between gap-3 md:col-span-2">
            <h2 id="avatar-judul" className="mr-auto text-xl font-bold">Avatar kamu</h2>
            <p className="inline-flex items-center gap-1.5 rounded-full border-2 border-noir bg-matcha-300 px-3 py-1 text-sm font-bold tabular-nums text-noir"><Star aria-hidden className="size-4 fill-current" />{wallet.balance} poin</p>
            <button type="button" aria-label="Tutup" onClick={() => dialog.current?.close()} className="grid size-11 cursor-pointer place-items-center rounded-full bg-zinc-800 hover:bg-zinc-700"><X aria-hidden className="size-4" /></button>
          </div>
          <div className="grid content-center gap-4">
            <Avatar value={preview} className="mx-auto my-2 size-32 md:size-60" />
            <input type="hidden" name="avatar" value={withFx(value, fx)} />
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => { setTab("rakit"); choose(randomRakit(wallet.owned)); }} className={secondaryButton}><Dices aria-hidden className="size-4" />Acak</button>
              {photo && <button type="button" aria-pressed={value === "google"} onClick={() => choose("google")} className={`${secondaryButton} aria-pressed:ring-2 aria-pressed:ring-accent`}>Pakai foto Google</button>}
            </div>
          </div>
          <div className="grid min-w-0 content-start gap-4">
            <div role="group" aria-label="Jenis avatar" className="grid grid-cols-3 rounded-full border-2 border-noir p-1 text-sm font-bold">
              {([["karakter", "Karakter"], ["rakit", "Rakit"], ["efek", "Efek"]] as const).map(([id, label]) => (
                <button key={id} type="button" aria-pressed={tab === id} onClick={() => { setTab(id); setTrying(null); if (id === "rakit") choose(toRakit(built)); }} className="min-h-10 cursor-pointer rounded-full aria-pressed:bg-noir aria-pressed:text-on-noir">{label}</button>
              ))}
            </div>
            {tab === "efek" ? (
              <div className={grid}>
                <button type="button" aria-pressed={!trying && fx === null} onClick={() => wearFx(null)} className={`${choice} text-xs font-bold`}>Polos</button>
                {EFFECTS.map((_, i) => option(`e-${i}`, fx === i, <Avatar value={`peep-0~e-${i}`} className="size-3/5" />))}
              </div>
            ) : tab === "karakter" ? (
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
                    ? BACKGROUNDS.map((color, i) => option(`w-${i}`, built[BG_AT] === i, <span className="size-8 rounded-full border-2 border-noir" style={{ background: color }} />))
                    : // Tiles change one part of a fixed base, so each picture is drawn once and cached.
                      SLOTS[slot].names.map((_, i) => option(`${SLOTS[slot].key}-${i}`, built[SLOTS[slot].at] === i, <Avatar value={toRakit([0, 0, 0, 0, 0, 0, 0].map((v, s) => (s === SLOTS[slot].at ? i : v)))} fx={false} className="size-full" />))}
                </div>
              </div>
            )}
            <div aria-live="polite" className="text-sm text-zinc-400">
              {trying ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p>{nameOf(trying)} terkunci{why && `, ${why}`}.{!trying.startsWith("e-") && !!tierOfPrice(PRICES[trying].price) && ` Efek: ${TIER_NAMES[tierOfPrice(PRICES[trying].price)]}${tierOfPrice(PRICES[trying].price) === 3 && trying.startsWith("peep-") ? ` ${LEGENDS[legendOf(trying)].name}` : ""}.`}</p>
                  <button type="button" disabled={!!why || buying} onClick={() => buy(trying)} className={`${primaryButton} disabled:cursor-not-allowed disabled:opacity-50`}>Buka seharga {PRICES[trying].price} poin</button>
                </div>
              ) : (
                <p>Poin didapat dari bab selesai ({POINTS.bab}), ujian akhir lulus ({POINTS.ujian}), dan badge ({POINTS.badge}).</p>
              )}
              {error && <p className="text-red-500">{error}</p>}
            </div>
          </div>
          <button disabled={!!trying} className={`${primaryButton} justify-center md:col-span-2 disabled:cursor-not-allowed disabled:opacity-50`}>Simpan avatar</button>
        </ActionForm>
      </dialog>
    </>
  );
}
