"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import TunedText from "@/components/text/TunedText";
import { FOCUS_RING } from "@/components/player/controls";
import { getAlbumWorld } from "@/lib/player-media";
import { STATIONS, sweep } from "@/lib/radio";
import { tick } from "@/lib/tick";
import { usePlayerStore } from "@/store/player-store";
import { useWorldStore } from "@/store/world-store";

const VISITED_KEY = "hasEnteredSite";
const DRAG_START_PX = 10;
/** Letting go on a clearer station than this goes there */
const CLEAR = 0.45;

/**
 * The opening screen: nothing but static, until the visitor tunes in. A tap enters. A finger
 * that slides across finds the albums in the static, and goes into the one it lets go of.
 */
export default function EnterOverlay() {
  const entered = useWorldStore((s) => s.entered);
  const hasTrack = usePlayerStore((s) => s.currentTrack !== null);
  const isMusicPlaying = usePlayerStore((s) => s.isPlaying);
  const isWatching = useWorldStore((s) => s.watching);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const openingRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const [heading, setHeading] = useState<string | null>(null);
  /** The world of the page behind, for when the slide ends in static */
  const behind = useRef(useWorldStore.getInitialState());
  const slide = useRef<{ x: number; isTuning: boolean } | null>(null);
  const wasSlide = useRef(false);
  const [tuning, setTuning] = useState<ReturnType<typeof sweep> | null>(null);

  useEffect(() => {
    // Browsers block sound without a fresh click, so a return visit starts silent
    if (sessionStorage.getItem(VISITED_KEY)) useWorldStore.setState({ entered: true });
  }, []);

  useEffect(() => {
    if (entered) return;
    openingRef.current?.focus({ preventScroll: true });
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [entered]);

  // The ambience makes room for real music
  useEffect(() => {
    if (isMusicPlaying || isWatching) audioRef.current?.pause();
  }, [isMusicPlaying, isWatching]);

  const playAmbience = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.5;
    audio.play().catch((error) => console.warn("The ambience could not play:", error));
  };

  const enter = (withSound: boolean) => {
    useWorldStore.setState({ entered: true });
    sessionStorage.setItem(VISITED_KEY, "true");
    if (withSound) playAmbience();
  };

  const tuneAt = (x: number) => {
    const next = sweep(x / window.innerWidth);
    if (next.signal > CLEAR && !(tuning && tuning.index === next.index && tuning.signal > CLEAR)) tick();
    setTuning(next);
    useWorldStore.getState().show(getAlbumWorld(STATIONS[next.index].album), { signal: next.signal });
  };
  const loseSignal = () => {
    slide.current = null;
    setTuning(null);
    useWorldStore.getState().show(behind.current.id, behind.current);
  };
  const letGo = () => {
    if (!slide.current?.isTuning || !tuning) {
      slide.current = null;
      return;
    }
    if (tuning.signal <= CLEAR) return loseSignal();
    slide.current = null;
    const href = `/albums/${STATIONS[tuning.index].album.id}`;
    setHeading(href);
    router.push(href);
  };
  // The opening stays until the album is behind it, so the home page does not flash by
  useEffect(() => {
    if (heading !== null && pathname === heading) enter(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page is there
  }, [heading, pathname]);

  return (
    <>
      <audio
        ref={audioRef}
        src="/ambient.mp3"
        loop
        preload="none"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      <AnimatePresence>
        {!entered && (
          <motion.div
            key="enter"
            ref={openingRef}
            role="dialog"
            aria-modal
            aria-label="Radiohead"
            tabIndex={-1}
            onKeyDown={(e) => {
              // The page behind is not there yet, for the keyboard either
              e.stopPropagation();
              if (e.key !== "Tab") return;
              e.preventDefault();
              const buttons = [...e.currentTarget.querySelectorAll("button")];
              const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
              const next = e.shiftKey ? (at <= 0 ? buttons.length - 1 : at - 1) : (at + 1) % buttons.length;
              buttons[next].focus();
            }}
            onPointerDown={(e) => {
              wasSlide.current = false;
              if (e.isPrimary && e.button === 0 && !heading) slide.current = { x: e.clientX, isTuning: false };
            }}
            onPointerMove={(e) => {
              const at = slide.current;
              if (!at || (!at.isTuning && Math.abs(e.clientX - at.x) < DRAG_START_PX)) return;
              if (!at.isTuning) behind.current = useWorldStore.getState();
              at.isTuning = wasSlide.current = true;
              tuneAt(e.clientX);
            }}
            onPointerUp={letGo}
            onPointerCancel={loseSignal}
            // The click that ends a slide is not a tap
            onClickCapture={(e) => wasSlide.current && e.detail > 0 && e.stopPropagation()}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9 }}
            className="fixed inset-0 z-[100] flex touch-none flex-col items-center justify-center text-center outline-none select-none"
          >
            <div
              aria-hidden
              className={`absolute inset-0 bg-[radial-gradient(circle_at_center,rgb(0_0_0/0.85),transparent_70%)] transition-opacity duration-300 ${
                tuning ? "opacity-0" : ""
              }`}
            />
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-56 bg-linear-to-t from-black via-black/75 to-transparent short:h-36" />
            <button
              type="button"
              onClick={() => enter(true)}
              className={`absolute inset-0 flex flex-col items-center justify-center gap-5 text-white outline-none short:pb-28 transition-opacity focus-visible:underline ${
                tuning ? "opacity-0" : ""
              }`}
            >
              <span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-red-600" />
              <span className="text-3xl font-black tracking-[-0.03em] md:text-5xl"><TunedText text="Tap to tune in" isOn /></span>
            </button>
            {tuning && (
              <div aria-hidden className="pointer-events-none absolute inset-x-6 top-[14svh] text-left mix-blend-difference md:inset-x-12">
                <p className="text-[clamp(5rem,27vw,13rem)] leading-[0.8] font-black tracking-[-0.06em] text-white tabular-nums short:text-6xl">
                  {tuning.mhz.toFixed(1)}
                </p>
                <p className="mt-4 text-3xl font-black tracking-[-0.03em] text-balance text-white md:text-5xl">
                  <TunedText
                    key={tuning.index}
                    text={STATIONS[tuning.index].album.title}
                    isOn={tuning.signal > CLEAR}
                    duration={450}
                  />
                </p>
              </div>
            )}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-28 text-white short:bottom-20">
              <p className={`mb-5 text-sm text-white/75 transition-opacity ${tuning ? "opacity-0" : ""}`}>
                or slide across to find a world
              </p>
              <div className="relative h-9">
                {STATIONS.map(({ album: { id, year } }, i) => (
                  <span
                    key={id}
                    className={`absolute top-0 flex -translate-x-1/2 flex-col items-center gap-1.5 text-sm tabular-nums transition-[color,scale] duration-200 ${
                      tuning?.index === i ? "scale-125 font-bold text-(--mood)" : "text-white/80"
                    }`}
                    style={{ left: `${((i + 0.5) / STATIONS.length) * 100}%` }}
                  >
                    <span className="h-3 w-px bg-current" />
                    {String(year).slice(2)}
                  </span>
                ))}
                <span
                  className={`absolute -top-3 h-9 w-0.5 -translate-x-1/2 bg-red-600 ${tuning ? "" : "opening-needle"}`}
                  style={tuning ? { left: `${tuning.at * 100}%` } : undefined}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => enter(false)}
              className={`absolute bottom-8 short:bottom-3 min-h-11 px-4 text-sm text-white/75 hover:text-white ${FOCUS_RING}`}
            >
              Enter without sound
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {entered && !isMusicPlaying && (
        <button
          type="button"
          aria-pressed={isPlaying}
          onClick={() => (isPlaying ? audioRef.current?.pause() : playAmbience())}
          className={`fixed left-4 z-40 flex min-h-11 items-center gap-2 px-2 text-xs text-white/65 transition-colors hover:text-white md:left-10 ${
            hasTrack ? "bottom-24 md:right-10 md:left-auto short:right-20" : "bottom-4"
          } ${FOCUS_RING}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${isPlaying ? "animate-pulse bg-red-600" : "bg-white/40"}`} />
          {isPlaying ? "Ambience on" : "Ambience off"}
        </button>
      )}
    </>
  );
}
