"use client";

import { Dices, Lock, Pencil, X } from "lucide-react";
import { useRef, useState } from "react";
import ActionForm from "@/components/admin/ActionForm";
import { primaryButton, secondaryButton } from "@/components/ui/styles";
import { needText, parseAvatar, randomAvatar, unlocked, type Combo, type Earned } from "@/lib/avatar";
import Avatar, { ACC_NAMES, COLOR_NAMES, COLORS, FACE_NAMES } from "./Avatar";

const ROWS = [
  { label: "Warna", names: COLOR_NAMES },
  { label: "Wajah", names: FACE_NAMES },
  { label: "Aksesori", names: ACC_NAMES },
];
const choice = "relative grid aspect-square min-h-11 cursor-pointer place-items-center rounded-xl border-2 border-transparent bg-zinc-800 aria-pressed:border-accent focus-visible:outline-2 focus-visible:outline-accent aria-disabled:opacity-50";

// saved: what the database holds ("" when never chosen).
export default function AvatarPicker({ saved, photo, earned }: { saved: string; photo: string | null; earned: Earned }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [google, setGoogle] = useState(saved === "google");
  const [combo, setCombo] = useState<Combo>(parseAvatar(saved));
  // Never chosen: the learner sees their Google photo; others see the default
  // face until the photo is picked and saved.
  const shown = saved === "google" || (!saved && photo) ? photo : saved;
  const [hint, setHint] = useState("");
  const value = google ? "google" : combo.join("-");
  const set = (row: number, i: number) => {
    if (!unlocked(row, i, earned)) return setHint(`${ROWS[row].names[i]} terkunci: ${needText(row, i)}.`);
    setHint("");
    setGoogle(false);
    setCombo(combo.map((v, r) => (r === row ? i : v)) as Combo);
  };
  return (
    <>
      <button type="button" aria-label="Ubah avatar" onClick={() => dialog.current?.showModal()} className="relative shrink-0 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-matcha-300">
        <Avatar value={shown} className="size-24 sm:size-28" />
        <span aria-hidden className="absolute right-0 bottom-0 grid size-9 place-items-center rounded-full border-2 border-noir bg-matcha-300 text-noir"><Pencil className="size-4" /></span>
      </button>
      <dialog ref={dialog} aria-labelledby="avatar-judul" onClick={(e) => e.target === dialog.current && dialog.current?.close()} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border-2 border-noir bg-zinc-900 p-0 text-zinc-50 shadow-hard-lg backdrop:bg-black/50">
        <ActionForm action="simpanAvatar" className="grid gap-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="avatar-judul" className="text-xl font-bold">Avatar kamu</h2>
            <button type="button" aria-label="Tutup" onClick={() => dialog.current?.close()} className="grid size-11 cursor-pointer place-items-center rounded-full bg-zinc-800 hover:bg-zinc-700"><X aria-hidden className="size-4" /></button>
          </div>
          <Avatar value={google ? photo : value} className="mx-auto size-32" />
          <input type="hidden" name="avatar" value={value} />
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => { setGoogle(false); setCombo(randomAvatar(earned)); }} className={secondaryButton}><Dices aria-hidden className="size-4" />Acak</button>
            {photo && <button type="button" aria-pressed={google} onClick={() => setGoogle(true)} className={`${secondaryButton} aria-pressed:ring-2 aria-pressed:ring-accent`}>Pakai foto Google</button>}
          </div>
          {ROWS.map((row, r) => (
            <fieldset key={row.label}>
              <legend className="mb-1 text-sm text-zinc-400">{row.label}</legend>
              <div className="grid grid-cols-6 gap-1.5">
                {row.names.map((name, i) => {
                  const locked = !unlocked(r, i, earned);
                  return (
                    <button key={name} type="button" aria-disabled={locked} aria-pressed={!google && combo[r] === i} aria-label={locked ? `${name}, terkunci: ${needText(r, i)}` : name} title={locked ? needText(r, i) : name} onClick={() => set(r, i)} className={choice}>
                      {r === 0 ? <span className="size-7 rounded-full border-2 border-noir" style={{ background: COLORS[i] }} /> : <Avatar value={(r === 1 ? [combo[0], i, 0] : [combo[0], combo[1], i]).join("-")} className="size-full" />}
                      {locked && <Lock aria-hidden className="absolute right-0.5 bottom-0.5 size-3.5" />}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <p aria-live="polite" className="text-sm text-zinc-400">{hint || `Kamu sudah selesai ${earned.bab} bab dan lulus ${earned.ujian} ujian. Ketuk gembok untuk lihat syaratnya.`}</p>
          <button className={`${primaryButton} justify-center`}>Simpan avatar</button>
        </ActionForm>
      </dialog>
    </>
  );
}
