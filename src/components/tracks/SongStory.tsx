"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { Pause, Play, X } from "lucide-react";
import { FOCUS_RING, IconButton } from "@/components/player/controls";
import TunedText from "@/components/text/TunedText";
import { useBackButton } from "@/hooks/useBackButton";
import { useGuestWorld } from "@/hooks/useGuestWorld";
import { useModal } from "@/hooks/useModal";
import { getAlbumWorld } from "@/lib/player-media";
import { tick } from "@/lib/tick";
import { usePlayerStore } from "@/store/player-store";
import type { Album, Track } from "@/types";

const SWIPE_PX = 45;

/** The parts of a story, in the order they are told */
export const storyOf = (track: Track) =>
  [track.description, ...(track.funFacts ?? []), track.productionNotes].filter((part): part is string => !!part);

/** The longer the text, the smaller the letters, so that every part fits on one screen */
function sizeOf(text: string) {
  const share = text.length < 70 ? 10.5 : text.length < 130 ? 8 : text.length < 220 ? 6.4 : 5.2;
  return `clamp(1.15rem, min(${share}vw, ${share * 0.92}svh), ${share * 0.42}rem)`;
}

interface SongStoryProps {
  album: Album;
  /** The songs that have a story */
  tracks: Track[];
  start: Track;
  onClose: () => void;
}

/** The story of a song, one thought to a screen, in front of its world. After the last one comes the next song. */
export default function SongStory({ album, tracks, start, onClose }: SongStoryProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ song: Math.max(0, tracks.indexOf(start)), part: 0 });
  const track = tracks[at.song];
  const parts = storyOf(track);
  const text = parts[at.part];
  const isCurrent = usePlayerStore((s) => s.currentAlbum?.id === album.id && s.currentTrack?.fileName === track.fileName);
  const isPlaying = usePlayerStore((s) => s.isPlaying) && isCurrent;
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const wasSwipe = useRef(false);

  useModal(ref);
  useBackButton(true, onClose);
  useGuestWorld(true, getAlbumWorld(album), 0.42, true);
  // The page puts its own Escape first, so this one listens before it
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [onClose]);

  const step = (by: 1 | -1) => {
    tick();
    const part = at.part + by;
    if (part >= 0 && part < parts.length) return setAt({ ...at, part });
    const song = at.song + by;
    if (song >= tracks.length) return onClose();
    if (song >= 0) setAt({ song, part: by > 0 ? 0 : storyOf(tracks[song]).length - 1 });
  };

  return createPortal(
    <motion.div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={`Story of ${track.title}`}
      tabIndex={-1}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      onKeyDown={(e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.stopPropagation(); // the player also listens for arrows
        step(e.key === "ArrowRight" ? 1 : -1);
      }}
      onPointerDown={(e) => {
        wasSwipe.current = false;
        swipe.current = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY } : null;
      }}
      onPointerUp={(e) => {
        const from = swipe.current;
        swipe.current = null;
        if (!from) return;
        const [x, y] = [e.clientX - from.x, e.clientY - from.y];
        if (Math.max(Math.abs(x), Math.abs(y)) < SWIPE_PX) return;
        wasSwipe.current = true;
        if (Math.abs(x) > Math.abs(y)) step(x < 0 ? 1 : -1);
        else if (y > 0) onClose();
      }}
      onPointerCancel={() => (swipe.current = null)}
      // The click that ends a swipe is not a tap
      onClickCapture={(e) => wasSwipe.current && e.detail > 0 && e.stopPropagation()}
      className="fixed inset-0 z-[65] flex touch-none flex-col justify-between overflow-hidden outline-none select-none"
    >
      {/* Taps: the left third goes back, the rest goes on */}
      <button type="button" aria-label="Previous part" onClick={() => step(-1)} className={`absolute inset-y-0 left-0 w-1/3 ${FOCUS_RING}`} />
      <button type="button" aria-label="Next part" onClick={() => step(1)} className={`absolute inset-y-0 right-0 w-2/3 ${FOCUS_RING}`} />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-black/85 to-transparent" />

      <header className="pointer-events-none relative px-6 pt-[calc(env(safe-area-inset-top)+1rem)] md:px-12">
        <div aria-hidden className="flex gap-1.5">
          {parts.map((part, i) => (
            <span
              key={part}
              className={`h-0.5 flex-1 transition-colors duration-300 ${i <= at.part ? "bg-(--mood)" : "bg-white/25"}`}
            />
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between gap-4">
          <p className="min-w-0 truncate text-base font-bold tracking-tight text-white">{track.title}</p>
          <IconButton label="Close the story" onClick={onClose} className="pointer-events-auto -mr-3">
            <X size={22} strokeWidth={1.75} />
          </IconButton>
        </div>
      </header>

      <div className="pointer-events-none relative flex flex-col gap-8 px-6 pb-[calc(env(safe-area-inset-bottom)+2rem)] md:px-12 md:pb-14 short:gap-4 short:pb-5">
        <p
          aria-live="polite"
          className="max-w-[34ch] leading-[1.06] font-black tracking-[-0.035em] text-pretty text-white"
          style={{ fontSize: sizeOf(text) }}
        >
          <TunedText key={`${at.song}-${at.part}`} text={text} isOn duration={650} />
        </p>
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() =>
              isCurrent ? usePlayerStore.getState().togglePlay() : usePlayerStore.getState().playTrack(album, track)
            }
            className={`pointer-events-auto flex h-12 items-center gap-2.5 rounded-full bg-white px-6 text-sm font-semibold text-black transition active:scale-95 ${FOCUS_RING}`}
          >
            {isPlaying ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
            {isPlaying ? "Pause" : "Play the song"}
          </button>
          <p className="text-sm text-white/75 tabular-nums">
            {at.part + 1} of {parts.length}
          </p>
        </div>
      </div>
    </motion.div>,
    document.body
  );
}
