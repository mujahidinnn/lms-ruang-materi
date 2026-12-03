"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  LayoutPanelTop,
  Maximize,
  Minimize,
  PanelBottom,
  PanelLeft,
  PanelRight,
  PanelTop,
} from "lucide-react";
import { mediumSrc, retryWith, thumbSrc, type Presentation } from "@/lib/slides";

type NavPosition = "bottom" | "top" | "left" | "right";

const NAV_POSITIONS: { id: NavPosition; label: string; icon: typeof PanelBottom }[] = [
  { id: "bottom", label: "Bawah", icon: PanelBottom },
  { id: "top", label: "Atas", icon: PanelTop },
  { id: "left", label: "Kiri", icon: PanelLeft },
  { id: "right", label: "Kanan", icon: PanelRight },
];

export default function PresentationViewer({
  presentation,
  resumeAt = null,
  onSlide,
  embedded = false,
}: {
  presentation: Presentation;
  resumeAt?: number | null;
  onSlide?: (index: number) => void;
  // Inside a page with its own header: no back link or title, and a height
  // that leaves room for the page around it.
  embedded?: boolean;
}) {
  const { title, slides } = presentation;
  const [index, setIndex] = useState(0);
  // Jump once when a saved position arrives after mount.
  const [resumed, setResumed] = useState<number | null>(null);
  if (resumeAt !== null && resumeAt !== resumed) {
    setResumed(resumeAt);
    setIndex(Math.min(Math.max(resumeAt, 0), slides.length - 1));
  }
  useEffect(() => onSlide?.(index), [index, onSlide]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [navPosition, setNavPosition] = useState<NavPosition>("bottom");
  const [isLayoutMenuOpen, setIsLayoutMenuOpen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const layoutMenuRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);

  const slide = slides[index];
  const isFirst = index === 0;
  const isLast = index === slides.length - 1;
  const isVerticalNav = navPosition === "left" || navPosition === "right";

  const goTo = useCallback(
    (next: number) => {
      setIndex(Math.min(Math.max(next, 0), slides.length - 1));
    },
    [slides.length]
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      switch (event.key) {
        case "ArrowRight":
        case "ArrowDown":
        case "PageDown":
        case " ":
          event.preventDefault();
          goTo(index + 1);
          break;
        case "ArrowLeft":
        case "ArrowUp":
        case "PageUp":
          event.preventDefault();
          goTo(index - 1);
          break;
        case "Home":
          event.preventDefault();
          goTo(0);
          break;
        case "End":
          event.preventDefault();
          goTo(slides.length - 1);
          break;
        case "f":
        case "F":
          toggleFullscreen();
          break;
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [index, goTo, slides.length]);

  useEffect(() => {
    // Scroll the thumbnail strip only; scrollIntoView would also move the
    // page when the viewer sits inside one.
    const el = thumbRefs.current[index];
    const strip = el?.closest("nav");
    if (!el || !strip) return;
    const a = el.getBoundingClientRect(), b = strip.getBoundingClientRect();
    strip.scrollBy({ left: a.left - b.left - (b.width - a.width) / 2, top: a.top - b.top - (b.height - a.height) / 2, behavior: "smooth" });
  }, [index]);

  // Warm the cache for the neighbouring slides, picking the same file from
  // the srcset as the stage will, so navigation doesn't wait on the network.
  useEffect(() => {
    for (const neighbour of [slides[index + 1], slides[index - 1]]) {
      if (!neighbour) continue;
      const img = new window.Image();
      img.sizes = isFullscreen ? "100vw" : "(min-width: 1280px) 1152px, 100vw";
      img.srcset = `${mediumSrc(neighbour)} 1600w, ${neighbour.src} ${neighbour.width}w`;
      img.src = mediumSrc(neighbour);
    }
  }, [index, slides, isFullscreen]);

  useEffect(() => {
    function onFullscreenChange() {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active) screen.orientation?.unlock?.();
    }
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!isLayoutMenuOpen) return;
    function onPointerDown(event: MouseEvent) {
      if (!layoutMenuRef.current?.contains(event.target as Node)) {
        setIsLayoutMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [isLayoutMenuOpen]);

  async function toggleFullscreen() {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    try {
      await stageRef.current?.requestFullscreen();
      // Orientation lock only works while fullscreen, and only on touch
      // devices that support it (Android Chrome; iOS Safari does not).
      if (window.matchMedia("(pointer: coarse)").matches) {
        await (
          screen.orientation as ScreenOrientation & {
            lock?: (orientation: "landscape") => Promise<void>;
          }
        ).lock?.("landscape");
      }
    } catch {
      // Fullscreen or orientation lock denied/unsupported: keep going.
    }
  }

  function onTouchStart(event: React.TouchEvent) {
    touchStartX.current = event.touches[0].clientX;
  }

  function onTouchEnd(event: React.TouchEvent) {
    if (touchStartX.current === null) return;
    const delta = event.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(delta) > 50) {
      goTo(delta < 0 ? index + 1 : index - 1);
    }
    touchStartX.current = null;
  }

  const ActiveLayoutIcon =
    NAV_POSITIONS.find((p) => p.id === navPosition)?.icon ?? LayoutPanelTop;

  const navPaddingClass = isVerticalNav
    ? navPosition === "left"
      ? "py-3 pl-3 pr-5"
      : "py-3 pr-3 pl-5"
    : navPosition === "top"
    ? "px-4 pb-5 pt-3 short:pb-2! short:pt-1.5! sm:px-6"
    : "px-4 pb-3 pt-5 short:pb-1.5! short:pt-2! sm:px-6";

  const navBorderClass = isVerticalNav
    ? navPosition === "left"
      ? ""
      : ""
    : navPosition === "top"
    ? ""
    : "";

  const navList = (
    <nav
      aria-label="Navigasi slide"
      className={`scrollbar-thin flex shrink-0 gap-3 short:gap-1.5! ${navBorderClass} ${navPaddingClass} ${
        isVerticalNav
          ? "w-40 flex-col overflow-y-auto sm:w-48"
          : "flex-row overflow-x-auto"
      }`}
    >
      {slides.map((thumb, i) => (
        <div
          key={thumb.src}
          className={`relative shrink-0 ${isVerticalNav ? "w-full" : ""}`}
        >
          <span
            aria-hidden="true"
            className={`absolute rounded-full bg-zinc-50 transition-opacity ${
              i === index ? "opacity-100" : "opacity-0"
            } ${
              isVerticalNav
                ? navPosition === "left"
                  ? "-right-2.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2"
                  : "-left-2.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2"
                : navPosition === "top"
                ? "-bottom-2.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2"
                : "-top-2.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2"
            }`}
          />
          <button
            ref={(el) => {
              thumbRefs.current[i] = el;
            }}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Ke slide ${i + 1}`}
            aria-current={i === index}
            className={`relative aspect-video overflow-hidden rounded-xl border-2 transition-colors ${
              isVerticalNav ? "w-full" : "h-14 shrink-0 short:h-9! sm:h-16"
            } ${
              i === index
                ? "border-zinc-50"
                : "border-transparent hover:border-zinc-700"
            }`}
          >
            <img
              src={thumbSrc(thumb)}
              {...retryWith(thumb.src)}
              alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover"
            />
          </button>
        </div>
      ))}
    </nav>
  );

  const stage = (
    <div
      ref={stageRef}
      className={`relative flex min-h-0 flex-1 items-center justify-center bg-zinc-950 [container-type:size] ${
        isFullscreen ? "" : "p-3 short:p-1.5! sm:p-6"
      }`}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Largest 16:9 box that fits the stage, so object-contain never
          letterboxes inside it (slides are all 3200x1800). */}
      <div
        style={{
          width: isFullscreen
            ? "min(100cqw, calc(100cqh * 16 / 9))"
            : "min(100cqw, 72rem, calc(100cqh * 16 / 9))",
        }}
        className={`relative aspect-video overflow-hidden bg-zinc-900 ${
          isFullscreen ? "" : "rounded-xl"
        }`}
      >
        {/* The pre-encoded AVIF variants as a srcset, so a phone does not
            load the 3200px file. */}
        <img
          key={slide.src}
          src={mediumSrc(slide)}
          srcSet={`${mediumSrc(slide)} 1600w, ${slide.src} ${slide.width}w`}
          sizes={isFullscreen ? "100vw" : "(min-width: 1280px) 1152px, 100vw"}
          alt={`${title}, slide ${index + 1} dari ${slides.length}`}
          fetchPriority="high"
          className="absolute inset-0 size-full object-contain"
        />
      </div>

      <button
        type="button"
        onClick={() => goTo(index - 1)}
        disabled={isFirst}
        aria-label="Slide sebelumnya"
        className="absolute left-3 top-1/2 hidden -translate-y-1/2 items-center justify-center rounded-full bg-zinc-900/90 p-3 shadow-soft text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-50 disabled:pointer-events-none disabled:opacity-0 sm:flex"
      >
        <ChevronLeft className="h-5 w-5" strokeWidth={1.75} />
      </button>
      <button
        type="button"
        onClick={() => goTo(index + 1)}
        disabled={isLast}
        aria-label="Slide berikutnya"
        className="absolute right-3 top-1/2 hidden -translate-y-1/2 items-center justify-center rounded-full bg-zinc-900/90 p-3 shadow-soft text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-50 disabled:pointer-events-none disabled:opacity-0 sm:flex"
      >
        <ChevronRight className="h-5 w-5" strokeWidth={1.75} />
      </button>
    </div>
  );

  // Embedded, the page around the viewer already has its <h1>.
  const Title = embedded ? "p" : "h1";
  return (
    <div className={`flex flex-col bg-zinc-950 text-zinc-50 ${embedded ? "h-[min(calc(100dvh-9rem),48rem,calc(56vw+11rem))] min-h-80" : "h-dvh"}`}>
      <header className="flex shrink-0 items-center justify-between gap-4 px-4 py-3 short:py-1.5! sm:px-6">
        <div className={`min-w-0 items-center gap-3 ${embedded ? "hidden" : "flex"}`}>
          <a
            href="/"
            aria-label="Kembali ke beranda"
            className="relative flex h-9 w-9 shrink-0 items-center after:absolute after:-inset-1 after:content-[''] short:after:-inset-2 justify-center rounded-full bg-zinc-900 shadow-soft text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-50 short:h-7! short:w-7!"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          </a>
          <Title className="truncate text-sm font-medium tracking-tight text-zinc-200">
            {title}
          </Title>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-3">
          <span className="font-mono text-xs tabular-nums text-zinc-500">
            {String(index + 1).padStart(2, "0")} /{" "}
            {String(slides.length).padStart(2, "0")}
          </span>
          <div className="relative" ref={layoutMenuRef}>
            <button
              type="button"
              onClick={() => setIsLayoutMenuOpen((open) => !open)}
              aria-label="Atur posisi daftar slide"
              aria-expanded={isLayoutMenuOpen}
              className="relative flex h-9 w-9 items-center after:absolute after:-inset-1 after:content-[''] short:after:-inset-2 justify-center rounded-full bg-zinc-900 shadow-soft text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-50 short:h-7! short:w-7!"
            >
              <ActiveLayoutIcon className="h-4 w-4" strokeWidth={1.75} />
            </button>
            {isLayoutMenuOpen && (
              <div className="absolute right-0 top-11 z-10 w-44 overflow-hidden rounded-2xl bg-zinc-900 p-1 shadow-soft">
                {NAV_POSITIONS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setNavPosition(id);
                      setIsLayoutMenuOpen(false);
                    }}
                    className={`flex min-h-11 w-full items-center gap-2.5 px-3 text-left text-xs transition-colors ${
                      id === navPosition
                        ? "bg-zinc-800/80 text-zinc-50"
                        : "text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-50"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Keluar layar penuh" : "Layar penuh"}
            className="relative flex h-9 w-9 items-center after:absolute after:-inset-1 after:content-[''] short:after:-inset-2 justify-center rounded-full bg-zinc-900 shadow-soft text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-50"
          >
            {isFullscreen ? (
              <Minimize className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Maximize className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </header>

      <div className="relative h-px w-full bg-zinc-900">
        <div
          className="h-full bg-zinc-50 transition-[width] duration-300 ease-out"
          style={{ width: `${((index + 1) / slides.length) * 100}%` }}
        />
      </div>

      <div
        className={`flex min-h-0 flex-1 ${
          isVerticalNav ? "flex-row" : "flex-col"
        }`}
      >
        {(navPosition === "top" || navPosition === "left") && navList}
        {stage}
        {(navPosition === "bottom" || navPosition === "right") && navList}
      </div>
    </div>
  );
}
