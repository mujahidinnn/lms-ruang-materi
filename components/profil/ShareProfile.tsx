"use client";

import { Copy, Download, MessageCircle, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { primaryButton, secondaryButton } from "@/components/ui/styles";
import Avatar from "./Avatar";

type Props = { name: string; avatar: string | null; url: string | null; stats: [label: string, value: number][]; awards: string[] };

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
async function drawCard({ name, avatar, url, stats, awards }: Props, svg: SVGSVGElement) {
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

  box(290, 90, 500, 100, INK, -2);
  text("Ruang Materi", 157, 48, MATCHA);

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
  spark(150, 330, 60);
  spark(950, 560, 45);
  spark(110, 780, 30);
  spark(255, 835, 28, PAPER);
  spark(825, 835, 26, MATCHA);

  const el = svg.cloneNode(true) as SVGSVGElement;
  el.setAttribute("width", "500");
  el.setAttribute("height", "500");
  const drawn = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(el))}`;
  // The Google photo falls back to the default face if it cannot be loaded.
  const photo = avatar?.startsWith("https://") ? await load(avatar).catch(() => null) : null;
  g.save();
  if (photo) {
    g.beginPath();
    g.arc(540, 580, 230, 0, Math.PI * 2);
    g.clip();
    g.drawImage(photo, 310, 350, 460, 460);
  } else g.drawImage(await load(drawn), 290, 325, 500, 500);
  g.restore();

  box(110, 850, 860, 150, PAPER, -2);
  text(name, 953, 76);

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
  text(url ? url.replace(/^https?:\/\//, "") : "ruang-materi.mujahidin.my.id", 1868, 36);
  return new Promise<Blob>((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail()), "image/png"));
}

export default function ShareProfile(props: Props) {
  const holder = useRef<HTMLSpanElement>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState("");
  // Props are fixed for the page load; a saved avatar reloads the page data.
  const key = JSON.stringify(props);
  useEffect(() => {
    let src = "";
    let gone = false;
    drawCard(props, holder.current!.querySelector("svg")!).then(
      (blob) => !gone && setPreview((src = URL.createObjectURL(blob))),
      () => {},
    );
    return () => {
      gone = true;
      if (src) URL.revokeObjectURL(src);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const caption = `Progres belajarku di Ruang Materi${props.url ? `: ${props.url}` : ""}`;

  // Instagram, TikTok, WhatsApp and Discord take the image through the
  // phone's share sheet; where there is none the image is downloaded.
  async function card(share: boolean) {
    setBusy(true);
    setNote("");
    try {
      const file = new File([await drawCard(props, holder.current!.querySelector("svg")!)], "profil-ruang-materi.png", { type: "image/png" });
      if (share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: caption });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(file);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        setNote("Gambar tersimpan. Unggah ke story atau chat kamu.");
      }
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setNote("Gagal membuat gambar. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid justify-items-start gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
      <div className="aspect-[9/16] w-44 -rotate-2 justify-self-center overflow-hidden rounded-2xl border-2 border-noir bg-matcha-300 shadow-hard-lg">
        {preview && <img src={preview} alt="Pratinjau gambar profilmu" className="size-full" />}
      </div>
      <div className="grid content-center gap-3">
      <span ref={holder} hidden>
        <Avatar value={props.avatar?.startsWith("https://") ? "" : props.avatar} />
      </span>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => card(true)} className={primaryButton}><Share2 aria-hidden className="size-4" />{busy ? "Menyiapkan" : "Pamerkan profil"}</button>
        <button type="button" disabled={busy} onClick={() => card(false)} className={secondaryButton}><Download aria-hidden className="size-4" />Unduh gambar</button>
        {props.url && <a href={`https://wa.me/?text=${encodeURIComponent(caption)}`} target="_blank" rel="noopener noreferrer" className={secondaryButton}><MessageCircle aria-hidden className="size-4" />WhatsApp</a>}
        {props.url && (
          <button type="button" onClick={() => navigator.clipboard.writeText(props.url!).then(() => setNote("Tautan disalin. Tempel di Discord atau bio."), () => setNote(props.url!))} className={secondaryButton}><Copy aria-hidden className="size-4" />Salin tautan</button>
        )}
      </div>
      <p aria-live="polite" className="text-sm text-accent empty:hidden">{note}</p>
      </div>
    </div>
  );
}
