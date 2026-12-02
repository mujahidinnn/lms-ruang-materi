"use client";

import { Dices, Lock, Pencil, Sparkles, Star, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import ActionForm from "@/components/admin/ActionForm";
import { primaryButton, secondaryButton } from "@/components/ui/styles";
import { blocker, isOpen, OPEN_AVATAR, parseAvatar, peepSrc, PEEPS, POINTS, PRICES, randomAvatar, TIER_NAMES, tierOfPrice, type Combo } from "@/lib/avatar";
import { rpc } from "@/lib/rpc";
import Avatar, { ACC_NAMES, COLOR_NAMES, COLORS, FACE_NAMES } from "./Avatar";

const ROWS = [
  { label: "Warna", names: COLOR_NAMES },
  { label: "Wajah", names: FACE_NAMES },
  { label: "Aksesori", names: ACC_NAMES },
];
// Cheapest first, so the free characters lead.
const PEEP_ORDER = Array.from({ length: PEEPS }, (_, i) => `peep-${i}`).sort((a, b) => (PRICES[a]?.price ?? 0) - (PRICES[b]?.price ?? 0));
const choice = "relative grid aspect-square min-h-11 cursor-pointer place-items-center rounded-xl border-2 border-transparent bg-zinc-800 aria-pressed:border-accent focus-visible:outline-2 focus-visible:outline-accent";

type Props = { saved: string; photo: string | null; balance: number; badges: number; owned: string[] };

// saved: what the database holds ("" when never chosen).
export default function AvatarPicker({ saved, photo, badges, ...start }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  // whole: the Google photo or a character; null means the assembled face.
  const [whole, setWhole] = useState<string | null>(saved === "google" || peepSrc(saved) ? saved : null);
  const [combo, setCombo] = useState<Combo>(parseAvatar(saved));
  // Kept here after a purchase, so the dialog stays open.
  const [wallet, setWallet] = useState({ balance: start.balance, owned: start.owned });
  const [trying, setTrying] = useState<string | null>(null); // a locked part
  const [tab, setTab] = useState<"karakter" | "rakit">(saved && !peepSrc(saved) && saved !== "google" ? "rakit" : "karakter");
  const [error, setError] = useState("");
  const [buying, setBuying] = useState(false);
  // Never chosen: the learner sees their Google photo; others see the default
  // face until the photo is picked and saved.
  const shown = saved === "google" || (!saved && photo) ? photo : saved;
  const value = whole ?? combo.join("-");
  const withPart = (part: string) => {
    const [row, i] = part.split("-").map(Number);
    return combo.map((v, r) => (r === row ? i : v)) as Combo;
  };
  const preview = trying ? (peepSrc(trying) ? trying : withPart(trying).join("-")) : whole === "google" ? photo : value;
  const why = trying ? blocker(trying, wallet.balance, badges) : "";
  const nameOf = (part: string) => {
    if (peepSrc(part)) return `Karakter ${Number(part.slice(5)) + 1}`;
    const [row, i] = part.split("-").map(Number);
    return ROWS[row].names[i];
  };

  const wear = (part: string) => {
    if (peepSrc(part)) return setWhole(part);
    setWhole(null);
    setCombo(withPart(part));
  };
  const pick = (part: string) => {
    setError("");
    setTab(peepSrc(part) ? "karakter" : "rakit");
    if (!isOpen(part, wallet.owned)) return setTrying(part);
    setTrying(null);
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
      setTrying(null);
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
      <button key={part} type="button" aria-pressed={trying ? trying === part : active} aria-label={locked ? `${nameOf(part)}, terkunci, ${price} poin` : nameOf(part)} title={nameOf(part)} onClick={() => pick(part)} className={choice}>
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
            <button type="button" onClick={() => { setWhole(null); setTrying(null); setCombo(randomAvatar(wallet.owned)); }} className={secondaryButton}><Dices aria-hidden className="size-4" />Acak</button>
            {photo && <button type="button" aria-pressed={whole === "google"} onClick={() => { setTrying(null); setWhole("google"); }} className={`${secondaryButton} aria-pressed:ring-2 aria-pressed:ring-accent`}>Pakai foto Google</button>}
          </div>
          <div role="group" aria-label="Jenis avatar" className="grid grid-cols-2 rounded-full border-2 border-noir p-1 text-sm font-bold">
            {([["karakter", "Karakter"], ["rakit", "Rakit sendiri"]] as const).map(([id, label]) => (
              <button key={id} type="button" aria-pressed={tab === id} onClick={() => { setTab(id); setTrying(null); }} className="min-h-10 cursor-pointer rounded-full aria-pressed:bg-noir aria-pressed:text-on-noir">{label}</button>
            ))}
          </div>
          {tab === "karakter" ? (
            <div className="grid max-h-64 auto-rows-max grid-cols-6 gap-2 overflow-y-auto p-1.5">
              {PEEP_ORDER.map((id) => option(id, whole === id, <Avatar value={id} fx={false} className="size-full" />))}
            </div>
          ) : (
            <>
          {ROWS.map((row, r) => (
            <fieldset key={row.label}>
              <legend className="mb-1 text-sm text-zinc-400">{row.label}</legend>
              <div className="grid grid-cols-6 gap-1.5">
                {row.names.map((_, i) => option(`${r}-${i}`, !whole && combo[r] === i, r === 0 ? <span className="size-7 rounded-full border-2 border-noir" style={{ background: COLORS[i] }} /> : <Avatar fx={false} value={(r === 1 ? [combo[0], i, 0] : [combo[0], combo[1], i]).join("-")} className="size-full" />))}
              </div>
            </fieldset>
          ))}
            </>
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
