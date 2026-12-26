"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ChevronUp,
  Heart,
  ListMusic,
  Mic2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
} from "lucide-react";
import type { Lyrics } from "@/lib/lyrics";
import { formatTime, getAlbumHref, getCoverUrl, trackKey } from "@/lib/player-media";
import { usePlayerStore } from "@/store/player-store";
import type { Album, Track } from "@/types";
import { FOCUS_RING, IconButton, VolumeControl } from "./controls";
import SeekBar from "./SeekBar";

const SWIPE_UP_PX = 40;

function Clock() {
  const progress = usePlayerStore((s) => Math.floor(s.progress));
  const duration = usePlayerStore((s) => Math.floor(s.duration));
  return (
    <span aria-hidden className="hidden w-24 text-right text-xs text-white/65 tabular-nums xl:block">
      {formatTime(progress)} / {formatTime(duration)}
    </span>
  );
}

interface MiniPlayerProps {
  album: Album;
  track: Track;
  lyrics: Lyrics | null;
  lyricsAvailable: boolean;
}

export default function MiniPlayer({ album, track, lyrics, lyricsAvailable }: MiniPlayerProps) {
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const hasError = usePlayerStore((s) => s.hasError);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const isQueueOpen = usePlayerStore((s) => s.isQueueOpen);
  const isFavourite = usePlayerStore((s) =>
    s.favourites.some((f) => trackKey(f.album, f.track) === trackKey(album, track))
  );
  const {
    togglePlay,
    next,
    previous,
    toggleExpanded,
    toggleFavourite,
    toggleQueue,
    toggleRepeat,
    toggleShuffle,
    openPanel,
  } = usePlayerStore.getState();
  const reducedMotion = useReducedMotion();
  const swipeStart = useRef<number | null>(null);

  return (
    <motion.section
      aria-label="Music player"
      initial={{ y: reducedMotion ? 0 : 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", damping: 28, stiffness: 260 }}
      className="fixed inset-x-0 bottom-0 z-50 bg-black/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl"
    >
      {/* The seek line is the top edge of the bar, across the whole screen */}
      <SeekBar lyrics={lyrics} amplitude={9} className="absolute! inset-x-0 -top-3 z-10 h-6" />

      <div className="flex h-20 items-center gap-2 px-4 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-6 lg:px-6">
        <div
          className="flex min-w-0 flex-1 touch-none items-center gap-3 lg:touch-auto"
          onPointerDown={(e) => {
            swipeStart.current = e.pointerType === "mouse" ? null : e.clientY;
          }}
          onPointerUp={(e) => {
            if (swipeStart.current !== null && swipeStart.current - e.clientY > SWIPE_UP_PX) toggleExpanded();
            swipeStart.current = null;
          }}
        >
          <button
            type="button"
            aria-label="Open player"
            onClick={toggleExpanded}
            className={`group relative h-13 w-13 shrink-0 overflow-hidden bg-white/10 ${FOCUS_RING}`}
          >
            <Image
              key={getCoverUrl(album, track)}
              src={getCoverUrl(album, track)}
              alt=""
              fill
              sizes="52px"
              unoptimized={getCoverUrl(album, track).startsWith("/api/")}
              draggable={false}
              className="object-cover transition duration-300 group-hover:brightness-50"
            />
            <ChevronUp
              size={22}
              className="absolute inset-0 m-auto text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
              style={{ margin: "auto" }}
            />
          </button>
          <div className="flex min-w-0 flex-col items-start">
            <button
              type="button"
              onClick={toggleExpanded}
              className={`max-w-full truncate text-left text-sm font-semibold text-white ${FOCUS_RING}`}
            >
              {track.title}
            </button>
            {hasError ? (
              <p role="alert" className="max-w-full truncate text-xs text-white/75">
                Could not load this track
              </p>
            ) : (
              <Link
                href={getAlbumHref(album)}
                className={`max-w-full truncate text-xs text-white/60 hover:text-white ${FOCUS_RING}`}
              >
                {album.title}
              </Link>
            )}
          </div>
          <IconButton
            label="Favourite"
            shortcut="F"
            pressed={isFavourite}
            onClick={() => toggleFavourite(album, track)}
            className="hidden lg:flex"
          >
            <Heart size={16} strokeWidth={1.75} fill={isFavourite ? "currentColor" : "none"} />
          </IconButton>
        </div>

        <div className="flex shrink-0 items-center lg:gap-2">
          <IconButton label="Shuffle" shortcut="S" pressed={shuffle} onClick={toggleShuffle} className="hidden lg:flex">
            <Shuffle size={16} strokeWidth={1.75} />
          </IconButton>
          <IconButton label="Previous track" shortcut="P" onClick={previous}>
            <SkipBack size={19} fill="currentColor" />
          </IconButton>
          <button
            type="button"
            aria-label={isPlaying ? "Pause" : "Play"}
            title={`${isPlaying ? "Pause" : "Play"} (Space)`}
            onClick={togglePlay}
            className={`flex h-11 w-11 items-center justify-center rounded-full bg-white text-black transition-transform duration-200 hover:scale-105 active:scale-95 ${FOCUS_RING}`}
          >
            {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          </button>
          <IconButton label="Next track" shortcut="N" onClick={next}>
            <SkipForward size={19} fill="currentColor" />
          </IconButton>
          <IconButton
            label={`Repeat: ${repeatMode === "one" ? "this track" : repeatMode}`}
            shortcut="R"
            pressed={repeatMode !== "off"}
            onClick={toggleRepeat}
            className="hidden lg:flex"
          >
            {repeatMode === "one" ? <Repeat1 size={16} strokeWidth={1.75} /> : <Repeat size={16} strokeWidth={1.75} />}
          </IconButton>
        </div>

        <div className="hidden items-center justify-end lg:flex">
          <Clock />
          {lyricsAvailable && (
            <IconButton label="Lyrics" shortcut="L" onClick={() => openPanel("lyrics")}>
              <Mic2 size={17} strokeWidth={1.75} />
            </IconButton>
          )}
          <IconButton label="Queue" shortcut="Q" pressed={isQueueOpen} onClick={toggleQueue}>
            <ListMusic size={18} strokeWidth={1.75} />
          </IconButton>
          <VolumeControl className="w-36" />
        </div>
      </div>
    </motion.section>
  );
}
