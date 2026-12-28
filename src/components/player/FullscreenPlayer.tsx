"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronDown,
  Heart,
  Keyboard,
  ListMusic,
  Mic2,
  Moon,
  Pause,
  Play,
  Pointer,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
} from "lucide-react";
import { useBackButton } from "@/hooks/useBackButton";
import { useModal } from "@/hooks/useModal";
import { useActiveLine } from "@/hooks/useActiveLine";
import { sungFor, type Lyrics } from "@/lib/lyrics";
import { formatTime, getAlbumHref, getCoverUrl, trackKey } from "@/lib/player-media";
import { moodOf } from "@/lib/world/moods";
import type { SceneId } from "@/lib/world/scene";
import { usePlayerStore, type PlayerPanel } from "@/store/player-store";
import { useWorldStore } from "@/store/world-store";
import type { Album, Track } from "@/types";
import TapeButton from "@/components/tape/TapeButton";
import HandText from "@/components/text/HandText";
import TunedText from "@/components/text/TunedText";
import { FOCUS_RING, IconButton, VolumeControl } from "./controls";
import CoverStage from "./CoverStage";
import LyricsPanel from "./LyricsPanel";
import PulseRing from "./PulseRing";
import QueuePanel from "./QueuePanel";
import SeekBar from "./SeekBar";
import SoundPanel from "./SoundPanel";

/** From here on a name would lie across the cover, so it keeps to the space under it, or beside it on a wide screen */
const LONG_NAME = 18;

function titleSizes({ length }: string) {
  const line = 150 / length;
  if (length < LONG_NAME) {
    const size = `clamp(2rem, min(13vw, 15vh, ${line.toFixed(1)}vw), 8rem)`;
    return { "--tall": size, "--wide": size };
  }
  return {
    // Two lines
    "--tall": `clamp(1.15rem, ${Math.min(7.8, 280 / length).toFixed(1)}vw, 4rem)`,
    // Up to four
    "--wide": `clamp(1.25rem, min(7vh, ${Math.min(3.8, 155 / length).toFixed(1)}vw), 6rem)`,
  };
}

const IDLE_MS = 4500;
const COVERED_MS = 700;
const EASE = [0.16, 1, 0.3, 1] as const;

const PANELS: { id: PlayerPanel; label: string; shortcut: string; icon: typeof Mic2 }[] = [
  { id: "lyrics", label: "Lyrics", shortcut: "L", icon: Mic2 },
  { id: "queue", label: "Queue", shortcut: "Q", icon: ListMusic },
  { id: "sound", label: "Sound", shortcut: "E", icon: SlidersHorizontal },
];

/** True after a while without any input, so the controls can get out of the way. */
function useIdle(enabled: boolean) {
  const [isIdle, setIsIdle] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let timer = setTimeout(() => setIsIdle(true), IDLE_MS);
    const wake = () => {
      setIsIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setIsIdle(true), IDLE_MS);
    };
    const events = ["pointermove", "pointerdown", "keydown", "wheel"] as const;
    events.forEach((name) => window.addEventListener(name, wake, { passive: true }));
    return () => {
      clearTimeout(timer);
      setIsIdle(false);
      events.forEach((name) => window.removeEventListener(name, wake));
    };
  }, [enabled]);
  return enabled && isIdle;
}

/** The line that is sung. Once the controls have left, it has the screen to itself. */
function CurrentLyric({ lyrics, world, isAlone }: { lyrics: Lyrics; world: SceneId; isAlone: boolean }) {
  const index = useActiveLine(lyrics);
  const text = lyrics.lines[index]?.text;
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  return (
    <AnimatePresence mode="wait" initial={false}>
      {text && (
        <motion.p
          key={`${index}-${isAlone}`}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          className={`text-balance text-white ${
            isAlone
              ? "text-(length:--tall) leading-[0.98] font-black tracking-[-0.04em] landscape:text-(length:--wide)"
              : "text-xl leading-snug font-semibold tracking-tight wide:text-right wide:text-2xl"
          }`}
          style={
            isAlone
              ? ({
                  "--tall": `clamp(2.4rem, min(${Math.max(8, 15 - text.length / 9)}vw, 15vh), 8rem)`,
                  // Under the cover: a pen is too thin to be read across it
                  "--wide": "clamp(1.6rem, 8vh, 5.5rem)",
                } as React.CSSProperties)
              : undefined
          }
        >
          <HandText text={text} world={world} isSung seconds={sungFor(lyrics, index)} isPaused={!isPlaying} />
        </motion.p>
      )}
    </AnimatePresence>
  );
}

function Times() {
  const progress = usePlayerStore((s) => Math.floor(s.progress));
  const duration = usePlayerStore((s) => Math.floor(s.duration));
  return (
    <div aria-hidden className="flex justify-between text-xs text-white/75 tabular-nums">
      <span>{formatTime(progress)}</span>
      <span>{formatTime(duration)}</span>
    </div>
  );
}

function SleepStatus() {
  const sleep = usePlayerStore((s) => s.sleep);
  const sleepAt = usePlayerStore((s) => s.sleepAt);
  const openPanel = usePlayerStore((s) => s.openPanel);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(timer);
  }, []);
  if (sleep === null) return null;
  const left = sleepAt ? `${Math.max(1, Math.ceil((sleepAt - now) / 60_000))} min` : "End of track";
  return (
    <button
      type="button"
      onClick={() => openPanel("sound")}
      aria-label={`Sleep timer: ${left}`}
      className={`flex h-11 items-center gap-1.5 px-2 text-xs text-white/75 hover:text-white ${FOCUS_RING}`}
    >
      <Moon size={14} /> {left}
    </button>
  );
}

interface FullscreenPlayerProps {
  album: Album;
  track: Track;
  lyrics: Lyrics | null;
  lyricsAvailable: boolean;
  lyricsLoading: boolean;
}

export default function FullscreenPlayer({
  album,
  track,
  lyrics,
  lyricsAvailable,
  lyricsLoading,
}: FullscreenPlayerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const hasNoWorld = useWorldStore((s) => s.unavailable);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const hasError = usePlayerStore((s) => s.hasError);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const storedPanel = usePlayerStore((s) => s.panel);
  const isFavourite = usePlayerStore((s) =>
    s.favourites.some((f) => trackKey(f.album, f.track) === trackKey(album, track))
  );
  const {
    togglePlay,
    next,
    previous,
    toggleExpanded,
    toggleFavourite,
    toggleHelp,
    togglePanel,
    toggleRepeat,
    toggleShuffle,
  } = usePlayerStore.getState();

  const panels = PANELS.filter((p) => p.id !== "lyrics" || lyricsAvailable);
  const panel = panels.some((p) => p.id === storedPanel) ? storedPanel : null;
  const isIdle = useIdle(isPlaying && !panel);
  useModal(rootRef);
  useBackButton(true, () => usePlayerStore.setState({ isExpanded: false }));

  // The page under the player leaves once the player covers it, and is back before it goes
  const isOpen = usePlayerStore((s) => s.isExpanded);
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => document.body.classList.add("player-open"), COVERED_MS);
    return () => {
      clearTimeout(timer);
      document.body.classList.remove("player-open");
    };
  }, [isOpen]);

  // Focus brings the controls back, so nothing invisible can be focused
  const chrome = `transition-opacity duration-700 focus-within:opacity-100 ${
    isIdle ? "pointer-events-none opacity-0" : "opacity-100"
  }`;

  const lyric = lyrics?.synced ? lyrics : null;
  const lyricAlone = isIdle && lyric !== null;

  const title = (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={`${trackKey(album, track)}-${panel ? "side" : "main"}`}
        exit={{ opacity: 0, transition: { duration: 0.12 } }}
        className="flex min-w-0 flex-col gap-1.5"
      >
        <h2
          className={`font-black tracking-[-0.035em] text-white ${
            panel ? "line-clamp-2 text-lg leading-tight pb-1 wide:text-4xl wide:leading-[1.1] short:text-lg" : `pb-[0.12em] text-(length:--tall) leading-[0.95] text-balance landscape:text-(length:--wide) ${
                  track.title.length < LONG_NAME ? "" : "landscape:max-w-[29vw]"
                }`
          }`}
          style={panel ? undefined : (titleSizes(track.title) as React.CSSProperties)}
        >
          <TunedText text={track.title} isOn world={album.id as SceneId} dances={isPlaying && !panel} />
        </h2>
        <Link
          href={getAlbumHref(album)}
          onClick={toggleExpanded}
          className={`w-fit max-w-full truncate text-sm text-white/75 underline-offset-4 hover:text-white hover:underline ${FOCUS_RING}`}
        >
          {album.title}
          {/* Collections only carry a placeholder year */}
          {album.year < 2020 && `, ${album.year}`}
        </Link>
        {hasError && (
          <p role="alert" className="text-sm text-white">
            This track could not be loaded. Press play to try again.
          </p>
        )}
      </motion.div>
    </AnimatePresence>
  );

  return (
    <motion.div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Now playing"
      tabIndex={-1}
      initial={{ opacity: 0, y: reducedMotion ? 0 : "8%" }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: reducedMotion ? 0 : "8%", transition: { duration: 0.28 } }}
      transition={{ duration: 0.5, ease: EASE }}
      style={{ "--mood": moodOf(album.id as SceneId).accent } as React.CSSProperties}
      className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-black outline-none"
    >
      <div
        className={`flex min-h-0 flex-1 pt-[calc(env(safe-area-inset-top)+4rem)] ${
          panel
            ? "flex-col gap-3 px-5 wide:flex-row wide:gap-16 wide:px-12 wide:pt-24 short:gap-8 short:pt-14"
            : "flex-col items-center justify-center px-5 pb-24 wide:px-12 wide:pb-16 short:pt-4 short:pb-4"
        }`}
      >
        {/* One element in both layouts, so the cover glides between them */}
        <div className={panel ? "flex items-center gap-4 wide:w-[34vw] wide:flex-col wide:items-start wide:justify-center wide:gap-6 short:gap-2" : "contents"}>
          <CoverStage
            coverUrl={getCoverUrl(album, track)}
            accentRGB={album.accentColorRGB}
            rootRef={rootRef}
            isIdle={isIdle}
            className={panel ? "w-16 wide:w-[min(30vw,46vh)] short:w-[24vh]" : "w-[min(74vw,54vh)] short:w-[44vh] small:mb-10 small:w-[min(74vw,35vh)]"}
          />
          {panel && <div className="relative min-w-0 flex-1 wide:w-full wide:flex-none">{title}</div>}
        </div>

        {panel && (
          <motion.div
            key={panel}
            initial={{ opacity: 0, x: reducedMotion ? 0 : 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="relative min-h-0 min-w-0 flex-1"
          >
            {panel === "lyrics" && (
              <LyricsPanel
                key={trackKey(album, track)}
                lyrics={lyrics}
                loading={lyricsLoading}
                world={album.id as SceneId}
              />
            )}
            {panel === "queue" && <QueuePanel />}
            {panel === "sound" && <SoundPanel />}
          </motion.div>
        )}
      </div>

      {/* Inverts whatever is behind it, so it stays readable over any cover */}
      {!panel && (
        <div className="pointer-events-none relative h-0 mix-blend-difference">
          <div className="absolute inset-x-5 bottom-3 flex flex-col gap-3 wide:inset-x-12 wide:flex-row wide:items-end wide:justify-between wide:gap-10 [&_a]:pointer-events-auto">
            <div
              className={`min-w-0 transition-opacity duration-700 ${
                lyricAlone ? "absolute bottom-0 opacity-0 focus-within:opacity-100 [&_a]:pointer-events-none!" : ""
              }`}
            >
              {title}
            </div>
            {lyric && (
              <div className={`flex min-h-7 shrink-0 items-end ${lyricAlone ? "w-full" : "wide:w-[26vw] wide:justify-end"}`}>
                <CurrentLyric
                  key={trackKey(album, track)}
                  lyrics={lyric}
                  world={album.id as SceneId}
                  isAlone={lyricAlone}
                />
              </div>
            )}
          </div>
        </div>
      )}

      <div
        className={`absolute inset-x-0 top-0 flex items-center justify-between px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] wide:px-9 wide:pt-6 ${chrome}`}
      >
        <IconButton label="Close player" shortcut="Esc" onClick={toggleExpanded}>
          <ChevronDown size={24} strokeWidth={1.75} />
        </IconButton>
        <div className="flex items-center">
          <SleepStatus />
          <IconButton label="Keyboard shortcuts" shortcut="?" onClick={toggleHelp} className="hidden wide:flex">
            <Keyboard size={19} strokeWidth={1.75} />
          </IconButton>
          {!hasNoWorld && (
            <IconButton
              label="Play with the song"
              shortcut="H"
              onClick={() => {
                toggleExpanded();
                useWorldStore.getState().setVanished(true);
              }}
            >
              <Pointer size={20} strokeWidth={1.75} />
            </IconButton>
          )}
          <TapeButton song={{ album, track }} />
          <IconButton
            label="Favourite"
            shortcut="F"
            pressed={isFavourite}
            onClick={() => toggleFavourite(album, track)}
          >
            <Heart size={20} strokeWidth={1.75} fill={isFavourite ? "currentColor" : "none"} />
          </IconButton>
        </div>
      </div>

      <div className="relative px-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] wide:px-12 wide:pb-7 short:pb-2">
        <SeekBar lyrics={lyrics} amplitude={20} className="h-12 short:h-8" />
        <div className={chrome}>
          <Times />
          <div className="grid grid-cols-1 items-center gap-1 pt-1 wide:grid-cols-[1fr_auto_1fr]">
            <div className="order-2 flex justify-center wide:order-1 wide:justify-start">
              {panels.map(({ id, label, shortcut, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={panel === id}
                  title={`${label} (${shortcut})`}
                  onClick={() => togglePanel(id)}
                  className={`flex h-11 items-center gap-2 px-3 text-sm transition-colors wide:first:pl-0 ${FOCUS_RING} ${
                    panel === id ? "text-(--mood)" : "text-white/65 hover:text-white"
                  }`}
                >
                  <Icon size={17} strokeWidth={panel === id ? 2.5 : 1.75} />
                  <span className={panel === id ? "underline underline-offset-8" : ""}>{label}</span>
                </button>
              ))}
            </div>
            <div className="order-1 flex items-center justify-center gap-2 wide:order-2 wide:gap-4">
              <IconButton label="Shuffle" shortcut="S" pressed={shuffle} onClick={toggleShuffle}>
                <Shuffle size={18} strokeWidth={1.75} />
              </IconButton>
              <IconButton label="Previous track" shortcut="P" onClick={previous}>
                <SkipBack size={24} fill="currentColor" />
              </IconButton>
              <button
                type="button"
                aria-label={isPlaying ? "Pause" : "Play"}
                title={`${isPlaying ? "Pause" : "Play"} (Space)`}
                onClick={togglePlay}
                className={`relative flex h-16 w-16 items-center justify-center rounded-full transition-transform duration-200 hover:scale-105 active:scale-90 ${FOCUS_RING}`}
              >
                <PulseRing isPlaying={isPlaying} />
                <span className="relative flex h-full w-full items-center justify-center rounded-full bg-white text-black">
                  {isPlaying ? <Pause size={26} fill="currentColor" /> : <Play size={26} fill="currentColor" />}
                </span>
              </button>
              <IconButton label="Next track" shortcut="N" onClick={next}>
                <SkipForward size={24} fill="currentColor" />
              </IconButton>
              <IconButton
                label={`Repeat: ${repeatMode === "one" ? "this track" : repeatMode}`}
                shortcut="R"
                pressed={repeatMode !== "off"}
                onClick={toggleRepeat}
              >
                {repeatMode === "one" ? <Repeat1 size={18} strokeWidth={1.75} /> : <Repeat size={18} strokeWidth={1.75} />}
              </IconButton>
            </div>
            <div className="order-3 hidden justify-end wide:flex">
              <VolumeControl className="w-44" />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
