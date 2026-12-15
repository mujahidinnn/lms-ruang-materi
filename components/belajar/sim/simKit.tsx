/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useEffect, useRef } from "react";
import { G } from "./Frame";

export const HOT = "#ff6b4a";
export const BLUE = "#7dd3fc";
export const range = "min-h-11 w-full accent-[var(--color-matcha-400)]";

export function Readout({ label, value, color = G }: { label: string; value: string; color?: string }) {
  return (
    <div className="min-w-0 rounded-xl bg-[#1d2213] px-1 py-2">
      <p className="text-[11px] text-[#a3ab8f]">{label}</p>
      <p className="text-sm font-extrabold sm:text-lg" style={{ color }}>{value}</p>
    </div>
  );
}

export function Status({ children, hot }: { children: React.ReactNode; hot?: boolean }) {
  return <p role="status" className={`mt-3 rounded-xl px-3 py-2 text-sm font-bold ${hot ? "bg-[#ff6b4a] text-[#12140d]" : "bg-zinc-800 text-zinc-300"}`}>{children}</p>;
}

// Loop rAF dengan langkah waktu tetap (dt detik simulasi). step() false = selesai.
export function useFixedLoop(active: boolean, dt: number, step: () => boolean, onFrame: () => void, speed = 1) {
  const stepR = useRef(step);
  const frameR = useRef(onFrame);
  stepR.current = step;
  frameR.current = onFrame;
  useEffect(() => {
    if (!active) return;
    let raf = 0, last = 0, acc = 0;
    const loop = (t: number) => {
      acc += last ? Math.min((t - last) / 1000, 0.05) * speed : 0;
      last = t;
      let go = true;
      while (acc >= dt && go) { acc -= dt; go = stepR.current(); }
      frameR.current();
      if (go) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active, dt, speed]);
}
