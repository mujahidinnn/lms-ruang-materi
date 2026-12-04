import { Check, Copy } from "lucide-react";

// Clicks are handled by the delegated script in src/components/CopyCode.astro.
export default function CopyButton({ code }: { code: string }) {
  return (
    <button
      type="button"
      data-copy={code}
      aria-label="Salin kode"
      className="group absolute top-2 right-2 grid size-9 place-items-center rounded-full bg-zinc-900 text-zinc-400 shadow-soft transition-colors hover:text-zinc-50 focus-visible:outline-2 focus-visible:outline-accent data-[copied]:text-emerald-400"
    >
      <Copy aria-hidden className="size-4 group-data-[copied]:hidden" />
      <Check aria-hidden className="hidden size-4 group-data-[copied]:block" />
    </button>
  );
}
