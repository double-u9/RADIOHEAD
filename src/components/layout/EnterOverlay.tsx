"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import TunedText from "@/components/text/TunedText";
import { FOCUS_RING } from "@/components/player/controls";
import { usePlayerStore } from "@/store/player-store";
import { useWorldStore } from "@/store/world-store";

const VISITED_KEY = "hasEnteredSite";

/** The opening screen: nothing but static, until the visitor tunes in. */
export default function EnterOverlay() {
  const entered = useWorldStore((s) => s.entered);
  const hasTrack = usePlayerStore((s) => s.currentTrack !== null);
  const isMusicPlaying = usePlayerStore((s) => s.isPlaying);
  const isWatching = useWorldStore((s) => s.watching);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const openingRef = useRef<HTMLDivElement>(null);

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
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9 }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,rgb(0_0_0/0.85),transparent_70%)] text-center outline-none"
          >
            <button
              type="button"
              onClick={() => enter(true)}
              className="absolute inset-0 flex flex-col items-center justify-center gap-5 text-white outline-none focus-visible:underline"
            >
              <span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-red-600" />
              <span className="text-3xl font-black tracking-[-0.03em] md:text-5xl"><TunedText text="Tap to tune in" isOn /></span>
            </button>
            <button
              type="button"
              onClick={() => enter(false)}
              className={`absolute bottom-10 min-h-11 px-4 text-sm text-white/75 hover:text-white ${FOCUS_RING}`}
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
            hasTrack ? "bottom-24" : "bottom-4"
          } ${FOCUS_RING}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${isPlaying ? "animate-pulse bg-red-600" : "bg-white/40"}`} />
          {isPlaying ? "Ambience on" : "Ambience off"}
        </button>
      )}
    </>
  );
}
