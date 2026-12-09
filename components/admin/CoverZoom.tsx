"use client";

import { X } from "lucide-react";
import { useRef } from "react";

// Project thumbnail; a click opens it large, the same way Avatar does.
export default function CoverZoom({ src, title }: { src: string; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" aria-label={`Lihat gambar ${title}`} onClick={() => dialog.current?.showModal()} className="aspect-[4/3] w-28 shrink-0 cursor-zoom-in overflow-hidden rounded-2xl bg-[#f2f1e9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:w-40">
        <img src={src} alt="" width="800" height="597" decoding="async" className="size-full object-cover" />
      </button>
      <dialog
        ref={dialog}
        aria-label={`Gambar ${title}`}
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        className="m-auto w-[min(50rem,calc(100vw-2rem))] rounded-2xl border-2 border-noir bg-zinc-900 p-0 text-zinc-50 shadow-hard-lg backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="grid gap-4 p-4">
          <img src={src} alt={`Gambar ${title}`} loading="lazy" className="h-auto w-full rounded-xl bg-[#f2f1e9]" />
          <div className="flex items-center justify-between gap-3 px-1">
            <p className="truncate font-semibold">{title}</p>
            <button type="button" aria-label="Tutup" onClick={() => dialog.current?.close()} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-zinc-800 hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-accent">
              <X aria-hidden className="size-4" />
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
