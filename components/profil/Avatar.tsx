import type { CSSProperties } from "react";
import { frameOf } from "@/lib/avatar-frames";
import { EFFECTS, particleAngles, splitFx } from "@/lib/avatar-fx";
import { legendOf, LEGENDS, parseAvatar, peepSrc, tierOf } from "@/lib/avatar";

const INK = "#0f100d";
export const COLORS = ["#c6e59a", "#ffffff", "#ffd3b8", "#fbe58c", "#c9dcff", "#f7c9de"];
export const COLOR_NAMES = ["Matcha", "Putih", "Persik", "Mentega", "Langit", "Mawar"];
export const FACE_NAMES = ["Senyum", "Tawa", "Kedip", "Keren", "Kaget", "Santai"];
export const ACC_NAMES = ["Polos", "Headphone", "Kacamata", "Topi", "Tunas", "Mahkota"];

const dot = (x: number) => <circle cx={x} cy="50" r="4" fill={INK} stroke="none" />;
const arc = (x: number) => <path d={`M${x - 6} 52q6-8 12 0`} />;
const FACES = [
  <>{dot(37)}{dot(59)}<path d="M37 64q11 10 22 0" /></>,
  <>{arc(37)}{arc(59)}<path d="M35 61h26q-2 15-13 15t-13-15z" fill={INK} /></>,
  <>{dot(37)}{arc(59)}<path d="M37 64q11 10 22 0" /></>,
  <><path d="M26 45h44M30 46h15q0 12-8 12t-7-12zM51 46h15q0 12-7 12t-8-12z" fill={INK} /><path d="M40 68q10 5 18-3" /></>,
  <>{dot(37)}{dot(59)}<ellipse cx="48" cy="68" rx="6" ry="7" fill={INK} /></>,
  <><path d="M31 50h12M53 50h12M40 66h16" /></>,
];
const ACCS = [
  null,
  <><path d="M14 54C12 4 84 4 82 54" /><rect x="7" y="46" width="13" height="24" rx="6" fill={INK} /><rect x="76" y="46" width="13" height="24" rx="6" fill={INK} /></>,
  <><circle cx="36" cy="50" r="11" /><circle cx="60" cy="50" r="11" /><path d="M47 49h2M25 48l-9-3M71 48l9-3" /></>,
  <><path d="M20 35C22 6 74 6 76 35z" fill={INK} /><path d="M70 35h20" strokeWidth="6" /></>,
  <><path d="M48 21V10" /><path d="M48 12C46 2 34 2 31 5c2 9 11 11 17 7zM48 12c2-8 12-10 17-7-2 8-11 11-17 7z" fill="#96bb45" /></>,
  <path d="M27 28l-4-22 14 11 11-15 11 15 14-11-4 22z" fill="#f5c945" />,
];

type Props = { value?: string | null; className?: string; fx?: boolean };

// value: "bg-face-acc", "peep-N", an https photo (the learner chose their
// Google photo), or empty for the default face. fx: false keeps it still
// (small part tiles in the picker).
export default function Avatar({ value, className = "size-11", fx = true }: Props) {
  const [base, effect] = splitFx(value);
  const worn = fx && effect !== null ? EFFECTS[effect] : null;
  const frame = worn && frameOf(worn.motion);
  if (worn)
    return (
      <span aria-hidden="true" className={`avatar-fx avatar-p-${worn.motion} shrink-0 ${className}`} style={{ "--ring": worn.ring } as CSSProperties}>
        <Face value={base} className="size-full" />
        {frame ? (
          <svg viewBox="-20 -20 140 140" className="avatar-frame" dangerouslySetInnerHTML={{ __html: frame }} />
        ) : (
          particleAngles(worn.motion).map((a, i) => <span key={i} className="avatar-p" style={{ "--i": i, "--a": `${a}deg` } as CSSProperties}>{worn.glyph}</span>)
        )}
      </span>
    );
  const tier = fx ? tierOf(base) : 0;
  if (!tier) return <Face value={base} className={`${className} shrink-0`} />;
  const legend = tier === 3 ? LEGENDS[legendOf(base)] : undefined;
  return (
    <span aria-hidden="true" className={`avatar-fx avatar-fx-${tier} shrink-0 ${className}${legend ? ` avatar-legend-${legendOf(base)}` : ""}`} style={legend && ({ "--ring": `conic-gradient(${legend.colors.join(", ")})`, "--spark": legend.spark } as CSSProperties)}>
      <Face value={base} className="size-full" />
      {tier === 3 && [0, 1, 2].map((i) => <span key={i} className={`avatar-spark avatar-spark-${i}`} />)}
    </span>
  );
}

function Face({ value, className }: { value?: string | null; className: string }) {
  if (value?.startsWith("https://")) return <img src={value} alt="" referrerPolicy="no-referrer" loading="lazy" className={`${className} rounded-full object-cover`} />;
  const peep = peepSrc(value);
  if (peep) return <img src={peep} alt="" loading="lazy" className={`${className} rounded-full`} />;
  const [bg, face, acc] = parseAvatar(value);
  return (
    <svg viewBox="0 0 96 96" aria-hidden="true" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {/* A light disc keeps the ink lines readable on dark cards and dark mode. */}
      <circle cx="48" cy="48" r="48" fill="#eef4dc" stroke="none" />
      <circle cx="48" cy="54" r="36" fill={COLORS[bg]} />
      {FACES[face]}
      {ACCS[acc]}
    </svg>
  );
}
