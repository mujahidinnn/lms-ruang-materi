import type { ReactNode } from "react";
import { G } from "./Frame";

export const HOT = "#ff6b4a";
export const INKTEXT = "#e8efd6";
export const MUTED = "#8a9171";
export const range = "min-h-11 w-full accent-[var(--color-matcha-400)]";

export function Readout({ label, value, hot }: { label: string; value: string; hot?: boolean }) {
  return (
    <div className="rounded-xl bg-[#1d2213] px-1 py-2">
      <p className="text-[11px] text-[#a3ab8f]">{label}</p>
      <p className="text-base font-extrabold sm:text-lg" style={{ color: hot ? HOT : G }}>{value}</p>
    </div>
  );
}

export function Feedback({ tone = "info", children }: { tone?: "info" | "hot" | "good"; children: ReactNode }) {
  const c = tone === "hot" ? "bg-[#ff6b4a] text-[#12140d]" : tone === "good" ? "bg-[#b5d36f] text-[#12140d]" : "bg-zinc-800 text-zinc-300";
  return <p role="status" className={`mt-3 rounded-xl px-3 py-2 text-sm font-bold ${c}`}>{children}</p>;
}

export function Arrow({ x1, y1, x2, y2, color }: { x1: number; y1: number; x2: number; y2: number; color: string }) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 1) return null;
  const ux = (x2 - x1) / len, uy = (y2 - y1) / len, h = Math.min(9, len * 0.6);
  const bx = x2 - ux * h, by = y2 - uy * h;
  return (
    <g stroke={color} fill={color}>
      <line x1={x1} y1={y1} x2={bx} y2={by} strokeWidth="3" strokeLinecap="round" />
      <path d={`M${x2} ${y2}L${bx - uy * h * 0.55} ${by + ux * h * 0.55}L${bx + uy * h * 0.55} ${by - ux * h * 0.55}Z`} strokeWidth="1" strokeLinejoin="round" />
    </g>
  );
}
