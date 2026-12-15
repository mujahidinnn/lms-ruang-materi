/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useEffect, useRef, type ReactNode } from "react";
import { G } from "./Frame";

export const HOT = "#ff6b4a";
export const range = "min-h-11 w-full accent-[var(--color-matcha-400)]";

export function Slider({ label, text, value, min, max, step, onChange }: { label: string; text: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <label className="grid gap-1 text-sm font-bold">{label}: {text}
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className={range} />
    </label>
  );
}

export function Readout({ label, value, hot }: { label: string; value: string; hot?: boolean }) {
  return (
    <div className="min-w-0 rounded-xl bg-[#1d2213] px-1 py-2">
      <p className="text-[11px] text-[#a3ab8f]">{label}</p>
      <p className="break-words text-sm font-extrabold sm:text-lg" style={{ color: hot ? HOT : G }}>{value}</p>
    </div>
  );
}

export function Status({ children, hot }: { children: ReactNode; hot?: boolean }) {
  return <p role="status" className={`mt-3 rounded-xl px-3 py-2 text-sm font-bold ${hot ? "bg-[#ff6b4a] text-[#12140d]" : "bg-zinc-800 text-zinc-300"}`}>{children}</p>;
}

// rAF dengan langkah waktu tetap 1/60 s; dibersihkan saat `on` false / unmount.
export function useLoop(on: boolean, tick: (dt: number) => void) {
  const ref = useRef(tick);
  ref.current = tick;
  useEffect(() => {
    if (!on) return;
    const DT = 1 / 60;
    let raf = 0, last = 0, acc = 0;
    const f = (ts: number) => {
      if (last) acc += Math.min(0.1, (ts - last) / 1000);
      last = ts;
      while (acc >= DT) { ref.current(DT); acc -= DT; }
      raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [on]);
}
