"use client";

import { Copy, Download, Image as ImageIcon, Mail, Share2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import BrandIcon, { type Brand } from "@/components/brand/BrandIcon";
import { primaryButton, secondaryButton } from "@/components/ui/styles";
import { frameOf, frameSvg } from "@/lib/avatar-frames";
import { EFFECTS, splitFx } from "@/lib/avatar-fx";
import { legendOf, LEGENDS, OPEN_AVATAR, peepSrc, PRICES, TIER_NAMES, tierOf } from "@/lib/avatar";
import { LOGO_SRC } from "@/lib/logo-svg";
import { SITE_URL } from "@/lib/site";
import Avatar from "./Avatar";

// Two buttons on one line on a phone, stacked under the card from sm up.
const compact = "max-sm:flex-1 max-sm:gap-1.5 max-sm:px-2 max-sm:text-xs max-sm:whitespace-nowrap max-[359px]:[&_svg]:hidden";

const Mark = ({ label }: { label: string }) => (label === "Email" ? <Mail aria-hidden className="size-5" /> : <BrandIcon name={label as Brand} />);

type Lesson = { chapter: string; topic: string; done: number; total: number };
// lesson turns the profile card into a "chapter finished" card.
type Props = { name: string; avatar: string | null; balance: number; url: string | null; stats?: [label: string, value: number][]; awards?: string[]; lesson?: Lesson };

// A taste of each effect tier, cheapest first.
const TEASERS = ["e-0", "e-5", "e-6", "e-10", "e-11", "e-14", "e-17", "peep-11", "peep-40", "peep-41", "peep-66"];
const INK = "#0f100d", MATCHA = "#c6e59a", PAPER = "#ffffff";

function load(src: string) {
  return new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // a tainted canvas cannot be exported
    img.referrerPolicy = "no-referrer";
    img.onload = () => ok(img);
    img.onerror = fail;
    img.src = src;
  });
}

// A 1080x1920 story card drawn in the browser; nothing is uploaded or stored.
async function drawCard({ name, avatar: worn, url, stats = [], awards = [], lesson }: Props, svg: SVGSVGElement) {
  const [avatar, effect] = splitFx(worn);
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1920;
  const g = c.getContext("2d")!;
  await document.fonts.ready;
  const family = getComputedStyle(document.body).fontFamily;
  const text = (s: string, y: number, size: number, color = INK, weight = 800) => {
    g.font = `${weight} ${size}px ${family}`;
    g.fillStyle = color;
    g.textAlign = "center";
    g.fillText(s, 540, y, 900);
  };
  // A white sticker: hard offset shadow, ink outline, optional tilt.
  const box = (x: number, y: number, w: number, h: number, fill: string, tilt = 0) => {
    g.save();
    g.translate(x + w / 2, y + h / 2);
    g.rotate((tilt * Math.PI) / 180);
    for (const [off, color] of [[12, INK], [0, fill]] as const) {
      g.beginPath();
      g.roundRect(-w / 2 + off, -h / 2 + off, w, h, 36);
      g.fillStyle = color;
      g.fill();
    }
    g.lineWidth = 6;
    g.strokeStyle = INK;
    g.stroke();
    g.restore();
  };
  const spark = (x: number, y: number, r: number, color = INK) => {
    g.beginPath();
    g.moveTo(x, y - r);
    for (const [dx, dy] of [[r, 0], [0, r], [-r, 0], [0, -r]]) g.quadraticCurveTo(x, y, x + dx, y + dy);
    g.fillStyle = color;
    g.fill();
  };
  g.fillStyle = MATCHA;
  g.fillRect(0, 0, 1080, 1920);
  g.fillStyle = "rgba(15,16,13,0.12)";
  for (let y = 30; y < 1920; y += 60) for (let x = 30; x < 1080; x += 60) g.fillRect(x, y, 6, 6);

  box(250, 90, 580, 110, PAPER, -2);
  g.drawImage(await load(LOGO_SRC), 285, 106, 78, 78);
  g.textAlign = "left";
  g.font = `800 52px ${family}`;
  g.fillStyle = INK;
  g.fillText("Ruang Materi", 385, 163, 410);

  // The avatar on a dark arch, with sparkles around it.
  g.beginPath();
  g.roundRect(210, 250, 660, 640, [330, 330, 48, 48]);
  g.fillStyle = INK;
  g.fill();
  // A light disc keeps the avatar's ink lines readable on the dark arch.
  g.beginPath();
  g.arc(540, 575, 275, 0, Math.PI * 2);
  g.fillStyle = PAPER;
  g.fill();
  // A still version of the avatar's effect: a colored ring, gold for legends.
  const tier = tierOf(avatar);
  if (tier) {
    const ring = g.createConicGradient(0, 540, 575);
    const legend = LEGENDS[legendOf(avatar)];
    const colors: readonly string[] = tier === 3 ? legend.colors : tier === 2 ? ["#96bb45", "#c9dcff", "#f7c9de", "#fbe58c", "#96bb45"] : [MATCHA, "#96bb45", MATCHA];
    colors.forEach((c, i) => ring.addColorStop(i / (colors.length - 1), c));
    g.beginPath();
    g.arc(540, 575, 262, 0, Math.PI * 2);
    g.lineWidth = 26;
    g.strokeStyle = ring;
    g.stroke();
    if (tier === 3) for (const [x, y, r] of [[290, 390, 46], [800, 470, 36], [330, 800, 30]]) spark(x, y, r, legend.spark);
  }
  // A bought effect: its ring and glyphs, still.
  if (effect !== null) {
    const { ring } = EFFECTS[effect];
    g.beginPath();
    g.arc(540, 575, 262, 0, Math.PI * 2);
    g.lineWidth = 26;
    g.strokeStyle = ring;
    g.stroke();
  }
  spark(150, 330, 60);
  spark(950, 560, 45);
  spark(110, 780, 30);

  // A character file or the Google photo; otherwise the drawn face, which is
  // also the fallback when the image cannot be loaded.
  const src = peepSrc(avatar) ?? (avatar?.startsWith("https://") ? avatar : null);
  const art = src ? await load(src).catch(() => null) : null;
  if (art) {
    g.save();
    g.beginPath();
    g.arc(540, 575, 245, 0, Math.PI * 2);
    g.clip();
    g.drawImage(art, 295, 330, 490, 490);
    g.restore();
  } else {
    const el = svg.cloneNode(true) as SVGSVGElement;
    el.setAttribute("width", "500");
    el.setAttribute("height", "500");
    g.drawImage(await load(`data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(el))}`), 290, 325, 500, 500);
  }

  const frame = effect === null ? undefined : frameOf(EFFECTS[effect].motion);
  if (frame) {
    // The face circle is 500 wide, so the 140-unit frame box is 700.
    const img = new Image();
    img.src = `data:image/svg+xml,${encodeURIComponent(frameSvg(frame, 700))}`;
    await img.decode();
    g.drawImage(img, 190, 225, 700, 700);
  }
  if (effect !== null) {
    g.font = "80px sans-serif";
    g.textAlign = "center";
    for (let i = 0; i < 5; i++) g.fillText(EFFECTS[effect].glyph, 540 + 295 * Math.sin((i * 2 * Math.PI) / 5), 605 - 295 * Math.cos((i * 2 * Math.PI) / 5)); // on the ring, clear of the face
  }

  box(110, 850, 860, 150, PAPER, -2);
  text(name, 953, 76);

  // At most two lines; the second ends in an ellipsis when it runs over.
  const lines = (s: string, max: number) => {
    const out = [""];
    for (const word of s.split(/\s+/)) {
      const next = `${out[out.length - 1]} ${word}`.trim();
      if (!out[out.length - 1] || g.measureText(next).width <= max) out[out.length - 1] = next;
      else if (out.length < 2) out.push(word);
      else {
        out[1] += "…";
        break;
      }
    }
    return out;
  };
  if (lesson) {
    box(90, 1070, 900, 420, INK, -1);
    text("Baru saja menyelesaikan", 1150, 38, MATCHA, 700);
    g.font = `800 64px ${family}`;
    lines(lesson.chapter, 800).forEach((l, i) => text(l, 1250 + i * 76, 64, PAPER));
    text(`Kelas ${lesson.topic}`, 1440, 36, MATCHA, 700);
    box(120, 1560, 840, 160, PAPER, 1);
    text(`${lesson.done} dari ${lesson.total} bab selesai`, 1625, 42);
    g.fillStyle = "#e3edc8";
    g.beginPath();
    g.roundRect(180, 1655, 720, 30, 15);
    g.fill();
    g.fillStyle = INK;
    g.beginPath();
    g.roundRect(180, 1655, Math.max(30, 720 * (lesson.done / Math.max(1, lesson.total))), 30, 15);
    g.fill();
  } else {
  stats.forEach(([label, value], i) => {
    const x = 90 + i * 310;
    box(x, 1070, 275, 220, i === 1 ? INK : PAPER, i - 1);
    const color = i === 1 ? MATCHA : INK;
    g.textAlign = "center";
    g.fillStyle = color;
    g.font = `800 100px ${family}`;
    g.fillText(String(value), x + 137, 1195);
    g.font = `700 32px ${family}`;
    g.fillText(label, x + 137, 1253);
  });

  const shown = awards.slice(0, 3);
  text(shown.length ? "Pencapaianku" : "Baru mulai, pantau terus", 1400, 52);
  shown.forEach((a, i) => {
    const y = 1445 + i * 110;
    box(120, y, 840, 84, PAPER, i % 2 ? 1 : -1);
    spark(180, y + 42, 26);
    g.fillStyle = INK;
    g.textAlign = "left";
    g.font = `700 36px ${family}`;
    g.fillText(a, 230, y + 55, 700);
  });
  if (awards.length > shown.length) text(`dan ${awards.length - shown.length} lainnya`, 1800, 32, INK, 700);
  }
  text(url ? url.replace(/^https?:\/\//, "") : "ruang-materi.my.id", 1868, 36);
  return new Promise<Blob>((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail()), "image/png"));
}

export default function ShareProfile(props: Props) {
  const holder = useRef<HTMLSpanElement>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState("");
  const [ready, setReady] = useState<File | null>(null);
  // Props are fixed for the page load; a saved avatar reloads the page data.
  const key = JSON.stringify(props);
  useEffect(() => {
    let src = "";
    let gone = false;
    drawCard(props, holder.current!.querySelector("svg")!).then(
      (blob) => {
        if (gone) return;
        setPreview((src = URL.createObjectURL(blob)));
        setReady(new File([blob], "profil-ruang-materi.png", { type: "image/png" }));
      },
      () => {},
    );
    return () => {
      gone = true;
      if (src) URL.revokeObjectURL(src);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const say = props.lesson ? `Aku baru menyelesaikan bab "${props.lesson.chapter}" di kelas ${props.lesson.topic}, Ruang Materi` : "Progres belajarku di Ruang Materi";
  const caption = `${say}${props.url ? `: ${props.url}` : ""}`;

  const dialog = useRef<HTMLDialogElement>(null);
  const makeFile = async () => new File([await drawCard(props, holder.current!.querySelector("svg")!)], "profil-ruang-materi.png", { type: "image/png" });

  async function run(job: () => Promise<void>) {
    setBusy(true);
    setNote("");
    try {
      await job();
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setNote("Gagal. Coba lagi atau pakai Unduh gambar.");
    } finally {
      setBusy(false);
    }
  }

  const download = () =>
    run(async () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await makeFile());
      a.download = "profil-ruang-materi.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      setNote("Gambar tersimpan. Unggah ke story atau chat kamu.");
    });

  // The clipboard gets a promise, so Safari still counts it as this click.
  const copyImage = () =>
    run(async () => {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": makeFile() })]);
      setNote("Gambar disalin. Tempel di chat Discord atau WhatsApp Web.");
    });

  // Without a public profile the link points at the site itself.
  const url = props.url ?? SITE_URL;
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(say);
  const both = encodeURIComponent(`${say}: ${url}`);
  const targets = [
    { label: "WhatsApp", href: `https://wa.me/?text=${both}` },
    { label: "Telegram", href: `https://t.me/share/url?url=${u}&text=${t}` },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { label: "X", href: `https://twitter.com/intent/tweet?text=${t}&url=${u}` },
    { label: "Threads", href: `https://www.threads.net/intent/post?text=${both}` },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { label: "Line", href: `https://social-plugins.line.me/lineit/share?url=${u}` },
    { label: "Reddit", href: `https://www.reddit.com/submit?url=${u}&title=${t}` },
    { label: "Email", href: `mailto:?subject=${t}&body=${both}` },
  ];
  // No web share link on these: the image is copied or saved on the same
  // click that opens them.
  const uploads = [
    { label: "Discord", href: "https://discord.com/channels/@me", copy: true },
    { label: "Instagram", href: "https://www.instagram.com/", copy: false },
    { label: "TikTok", href: "https://www.tiktok.com/upload", copy: false },
  ];
  const tile = "grid min-h-16 cursor-pointer place-items-center content-center gap-1 rounded-xl bg-zinc-800 p-2 text-xs font-semibold hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-accent";
  const tryOn = (part?: string) => window.dispatchEvent(new CustomEvent(OPEN_AVATAR, { detail: part }));
  const feedback = <p aria-live="polite" className="text-sm text-accent empty:hidden">{note}</p>;

  return (
    <div className="grid justify-items-start gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
      {/* The card with its two buttons under it. */}
      <div className="grid w-full content-start gap-3">
      <div className="aspect-[9/16] w-44 -rotate-2 justify-self-center overflow-hidden rounded-2xl border-2 border-noir bg-matcha-300 shadow-hard-lg">
        {preview && <img src={preview} alt="Pratinjau gambar yang akan dibagikan" className="size-full" />}
      </div>
        <div className="flex gap-2 sm:mt-2 sm:flex-col">
          <button type="button" disabled={busy} onClick={() => dialog.current?.showModal()} className={`${primaryButton} ${compact} sm:px-3 sm:text-sm`}><Share2 aria-hidden className="size-4" />{props.lesson ? "Pamerkan" : "Pamerkan profil"}</button>
          <button type="button" disabled={busy} onClick={download} className={`${secondaryButton} ${compact}`}><Download aria-hidden className="size-4" />Unduh gambar</button>
        </div>
        {feedback}
      </div>
      <div className="grid w-full content-start gap-3">
        <span ref={holder} hidden>
          <Avatar fx={false} value={props.avatar?.startsWith("https://") || peepSrc(splitFx(props.avatar)[0]) ? "" : props.avatar} />
        </span>
        {!props.lesson && <div className="grid gap-3 rounded-2xl bg-noir p-4 text-on-noir">
          <p className="font-bold">Bikin kartumu lebih mencolok</p>
          <p className="text-sm text-on-noir/70">Ketuk untuk mencoba. Poinmu {props.balance}, tambah lagi dengan menyelesaikan bab.</p>
          <ul className="grid grid-cols-4 justify-items-center gap-x-2 gap-y-4 max-[379px]:grid-cols-3">
            {TEASERS.map((part) => {
              const value = part.startsWith("e-") ? `peep-0~${part}` : part;
              return (
                <li key={part}>
                  <button type="button" onClick={() => tryOn(part)} className="grid cursor-pointer justify-items-center gap-3 rounded-xl p-1 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-matcha-300">
                    <Avatar value={value} className="size-12" />
                    <span>{part.startsWith("e-") ? EFFECTS[Number(part.slice(2))].name : tierOf(part) === 3 ? LEGENDS[legendOf(part)].name : TIER_NAMES[tierOf(part)]}</span>
                    <span className="whitespace-nowrap tabular-nums text-on-noir/60">{PRICES[part].price} poin</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={() => tryOn()} className="min-h-11 cursor-pointer justify-self-start rounded-full bg-matcha-300 px-5 text-sm font-bold text-noir">Atur avatar</button>
        </div>}
      </div>
      <dialog ref={dialog} aria-labelledby="bagikan-judul" onClose={() => setNote("")} onClick={(e) => e.target === dialog.current && dialog.current?.close()} className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border-2 border-noir bg-zinc-900 p-0 text-zinc-50 shadow-hard-lg backdrop:bg-black/50">
        <div className="grid max-h-[90dvh] gap-3 overflow-y-auto p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="bagikan-judul" className="text-xl font-bold">{props.lesson ? "Pamerkan bab" : "Pamerkan profil"}</h2>
            <button type="button" aria-label="Tutup" onClick={() => dialog.current?.close()} className="grid size-11 cursor-pointer place-items-center rounded-full bg-zinc-800 hover:bg-zinc-700"><X aria-hidden className="size-4" /></button>
          </div>
          {preview && <img src={preview} alt="" className="mx-auto h-44 rounded-xl border-2 border-noir" />}
          {/* The file is already drawn: share() has to run inside the click, or browsers refuse it. */}
          {ready && navigator.canShare?.({ files: [ready] }) && (
            <button type="button" disabled={busy} onClick={() => run(() => navigator.share({ files: [ready], text: caption }))} className={`${secondaryButton} justify-center`}><Share2 aria-hidden className="size-4" />Bagikan lewat aplikasi</button>
          )}
          <button type="button" disabled={busy} onClick={copyImage} className={`${primaryButton} justify-center`}><ImageIcon aria-hidden className="size-4" />Salin gambar</button>
          <div className="grid grid-cols-4 gap-2 max-[379px]:grid-cols-3">
            {targets.map(({ label, href }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={tile}><Mark label={label} />{label}</a>
            ))}
            {uploads.map(({ label, href, copy }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" onClick={() => void (copy ? copyImage() : download())} className={tile}><Mark label={label} />{label}</a>
            ))}
          </div>
          <p className="text-sm text-zinc-400">Discord: gambar disalin, tinggal tempel. Instagram dan TikTok: gambar diunduh, tinggal unggah.{!props.url && " Aktifkan profil publik supaya tautannya mengarah ke profilmu."}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => navigator.clipboard.writeText(url).then(() => setNote("Tautan disalin."), () => setNote(url))} className={`${secondaryButton} justify-center`}><Copy aria-hidden className="size-4" />Salin tautan</button>
            <button type="button" disabled={busy} onClick={download} className={`${secondaryButton} justify-center`}><Download aria-hidden className="size-4" />Unduh</button>
          </div>
          {feedback}
        </div>
      </dialog>
    </div>
  );
}
