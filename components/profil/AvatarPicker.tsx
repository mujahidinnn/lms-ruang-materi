"use client";

import { Dices, Lock, Pencil, Star, X } from "lucide-react";
import { useRef, useState } from "react";
import ActionForm from "@/components/admin/ActionForm";
import { primaryButton, secondaryButton } from "@/components/ui/styles";
import { blocker, isOpen, parseAvatar, POINTS, PRICES, randomAvatar, type Combo } from "@/lib/avatar";
import { rpc } from "@/lib/rpc";
import Avatar, { ACC_NAMES, COLOR_NAMES, COLORS, FACE_NAMES } from "./Avatar";

const ROWS = [
  { label: "Warna", names: COLOR_NAMES },
  { label: "Wajah", names: FACE_NAMES },
  { label: "Aksesori", names: ACC_NAMES },
];
const choice = "relative grid aspect-square min-h-11 cursor-pointer place-items-center rounded-xl border-2 border-transparent bg-zinc-800 aria-pressed:border-accent focus-visible:outline-2 focus-visible:outline-accent";

type Props = { saved: string; photo: string | null; balance: number; badges: number; owned: string[] };

// saved: what the database holds ("" when never chosen).
export default function AvatarPicker({ saved, photo, badges, ...start }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [google, setGoogle] = useState(saved === "google");
  const [combo, setCombo] = useState<Combo>(parseAvatar(saved));
  // Kept here after a purchase, so the dialog stays open.
  const [wallet, setWallet] = useState({ balance: start.balance, owned: start.owned });
  const [trying, setTrying] = useState<[row: number, i: number] | null>(null);
  const [error, setError] = useState("");
  const [buying, setBuying] = useState(false);
  // Never chosen: the learner sees their Google photo; others see the default
  // face until the photo is picked and saved.
  const shown = saved === "google" || (!saved && photo) ? photo : saved;
  const value = google ? "google" : combo.join("-");
  const preview = trying ? combo.map((v, r) => (r === trying[0] ? trying[1] : v)).join("-") : google ? photo : value;
  const part = trying ? `${trying[0]}-${trying[1]}` : "";
  const why = trying ? blocker(part, wallet.balance, badges) : "";

  const pick = (row: number, i: number) => {
    setGoogle(false);
    setError("");
    if (!isOpen(row, i, wallet.owned)) return setTrying([row, i]);
    setTrying(null);
    setCombo(combo.map((v, r) => (r === row ? i : v)) as Combo);
  };

  async function buy([row, i]: [number, number]) {
    setBuying(true);
    setError("");
    try {
      const res = await rpc("beliBagianAvatar")(`${row}-${i}`);
      if (res.error !== undefined) return setError(res.error);
      setWallet({ balance: res.balance, owned: [...wallet.owned, `${row}-${i}`] });
      setCombo(combo.map((v, r) => (r === row ? i : v)) as Combo);
      setTrying(null);
    } catch {
      setError("Gagal membuka. Coba lagi.");
    } finally {
      setBuying(false);
    }
  }

  return (
    <>
      <button type="button" aria-label="Ubah avatar" onClick={() => dialog.current?.showModal()} className="relative shrink-0 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-matcha-300">
        <Avatar value={shown} className="size-24 sm:size-28" />
        <span aria-hidden className="absolute right-0 bottom-0 grid size-9 place-items-center rounded-full border-2 border-noir bg-matcha-300 text-noir"><Pencil className="size-4" /></span>
      </button>
      <dialog ref={dialog} aria-labelledby="avatar-judul" onClose={() => setTrying(null)} onClick={(e) => e.target === dialog.current && dialog.current?.close()} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border-2 border-noir bg-zinc-900 p-0 text-zinc-50 shadow-hard-lg backdrop:bg-black/50">
        <ActionForm action="simpanAvatar" className="grid gap-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="avatar-judul" className="mr-auto text-xl font-bold">Avatar kamu</h2>
            <p className="inline-flex items-center gap-1.5 rounded-full border-2 border-noir bg-matcha-300 px-3 py-1 text-sm font-bold tabular-nums text-noir"><Star aria-hidden className="size-4 fill-current" />{wallet.balance} poin</p>
            <button type="button" aria-label="Tutup" onClick={() => dialog.current?.close()} className="grid size-11 cursor-pointer place-items-center rounded-full bg-zinc-800 hover:bg-zinc-700"><X aria-hidden className="size-4" /></button>
          </div>
          <Avatar value={preview} className="mx-auto size-32" />
          <input type="hidden" name="avatar" value={value} />
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => { setGoogle(false); setTrying(null); setCombo(randomAvatar(wallet.owned)); }} className={secondaryButton}><Dices aria-hidden className="size-4" />Acak</button>
            {photo && <button type="button" aria-pressed={google} onClick={() => { setTrying(null); setGoogle(true); }} className={`${secondaryButton} aria-pressed:ring-2 aria-pressed:ring-accent`}>Pakai foto Google</button>}
          </div>
          {ROWS.map((row, r) => (
            <fieldset key={row.label}>
              <legend className="mb-1 text-sm text-zinc-400">{row.label}</legend>
              <div className="grid grid-cols-6 gap-1.5">
                {row.names.map((name, i) => {
                  const locked = !isOpen(r, i, wallet.owned);
                  const price = PRICES[`${r}-${i}`]?.price;
                  const active = trying?.[0] === r ? trying[1] === i : !google && combo[r] === i;
                  return (
                    <button key={name} type="button" aria-pressed={active} aria-label={locked ? `${name}, terkunci, ${price} poin` : name} title={name} onClick={() => pick(r, i)} className={choice}>
                      {r === 0 ? <span className="size-7 rounded-full border-2 border-noir" style={{ background: COLORS[i] }} /> : <Avatar value={(r === 1 ? [combo[0], i, 0] : [combo[0], combo[1], i]).join("-")} className="size-full" />}
                      {locked && <span aria-hidden className="absolute -right-1 -bottom-1 inline-flex items-center gap-0.5 rounded-full bg-noir px-1.5 text-[10px] font-bold tabular-nums text-on-noir"><Lock className="size-2.5" />{price}</span>}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <div aria-live="polite" className="text-sm text-zinc-400">
            {trying ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p>{ROWS[trying[0]].names[trying[1]]} terkunci{why && `, ${why}`}.</p>
                <button type="button" disabled={!!why || buying} onClick={() => buy(trying)} className={`${primaryButton} disabled:cursor-not-allowed disabled:opacity-50`}>Buka seharga {PRICES[part].price} poin</button>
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
