"use client";

import { useEffect, useRef, useState } from "react";
import { Rock_Salt } from "next/font/google";
import { Reorder, useDragControls } from "framer-motion";
import { GripVertical, Pause, Play, RotateCcw, X } from "lucide-react";
import { FOCUS_RING, IconButton, PlayingBars } from "@/components/player/controls";
import Cassette from "@/components/tape/Cassette";
import GiveTape from "@/components/tape/GiveTape";
import SongPicker from "@/components/tape/SongPicker";
import { audioEngine } from "@/lib/audio-engine";
import { formatTime, getAlbumWorld, trackKey } from "@/lib/player-media";
import { isEmpty, isSame, lengthOf, NAME_LENGTH, SIDE_NAMES, songAt, songsOf, type Side, type Song } from "@/lib/tape";
import { tick } from "@/lib/tick";
import { usePlayerStore } from "@/store/player-store";
import { isOnDeck, useTapeStore } from "@/store/tape-store";
import { usePageWorld } from "@/store/world-store";

const rockSalt = Rock_Salt({ weight: "400", subsets: ["latin"] });

const PILL = `flex h-12 items-center gap-2.5 rounded-full px-5 text-sm font-semibold transition disabled:opacity-40 ${FOCUS_RING}`;

interface RowProps {
  song: Song;
  isCurrent: boolean;
  isPlaying: boolean;
  /** Missing on somebody else's tape */
  onMove?: (step: number) => void;
  onRemove?: () => void;
  onPlay: () => void;
}

function Row({ song, isCurrent, isPlaying, onMove, onRemove, onPlay }: RowProps) {
  const drag = useDragControls();
  const { title, durationSeconds } = song.track;
  return (
    <Reorder.Item
      value={trackKey(song.album, song.track)}
      dragListener={false}
      dragControls={drag}
      whileDrag={{ backgroundColor: "rgb(255 255 255 / 0.14)", zIndex: 1 }}
      className="relative flex items-center border-t border-white/12"
    >
      {onMove && (
        <button
          type="button"
          aria-label={`Move ${title}. Use the up and down arrow keys.`}
          onPointerDown={(e) => drag.start(e)}
          onKeyDown={(e) => {
            if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
            e.preventDefault();
            e.stopPropagation();
            onMove(e.key === "ArrowUp" ? -1 : 1);
          }}
          className={`-ml-3 flex h-14 w-10 shrink-0 cursor-grab touch-none items-center justify-center text-white/50 hover:text-white ${FOCUS_RING}`}
        >
          <GripVertical size={17} />
        </button>
      )}
      <button
        type="button"
        aria-label={`Play ${title}`}
        aria-current={isCurrent || undefined}
        onClick={onPlay}
        className={`flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 text-left ${FOCUS_RING}`}
      >
        <span className={`min-w-0 flex-1 text-lg leading-tight font-bold tracking-[-0.02em] ${isCurrent ? "text-(--mood)" : "text-white"}`}>
          {title}
        </span>
        {isCurrent ? (
          <PlayingBars paused={!isPlaying} />
        ) : (
          <span className="text-sm text-white/65 tabular-nums">{formatTime(durationSeconds)}</span>
        )}
      </button>
      {onRemove && (
        <IconButton label={`Take ${title} off the tape`} onClick={onRemove} className="-mr-3">
          <X size={16} />
        </IconButton>
      )}
    </Reorder.Item>
  );
}

/** A tape of the visitor's own songs. Its reels can be wound by hand, and a link carries all of it. */
export default function TapePage() {
  const { mine, guest, side, cue, open, rename, toggle, reorder, turnOver, wind, keepGuest, leaveGuest } = useTapeStore();
  const tape = guest ?? mine;
  const songs = tape.sides[side];
  const length = lengthOf(songs);
  const { currentAlbum, currentTrack, isPlaying, queue, progress } = usePlayerStore();
  const { playInOrder, pause, resume, seek } = usePlayerStore.getState();
  /** Where a finger holds the tape right now */
  const [held, setHeld] = useState<number | null>(null);

  const current = currentAlbum && currentTrack ? { album: currentAlbum, track: currentTrack } : null;
  const onDeck = isOnDeck(tape, { queue, currentTrack });
  const playingSide: Side | null = !onDeck || !current ? null : tape.sides[0].some((song) => isSame(song, current)) ? 0 : 1;
  const isUp = playingSide === side;
  const index = isUp && current ? songs.findIndex((song) => isSame(song, current)) : -1;
  const position = held ?? (index >= 0 ? lengthOf(songs.slice(0, index)) + progress : Math.min(cue[side], length));
  const isRunning = isUp && isPlaying;
  const head = songs.length ? songs[songAt(songs, position).index] : null;

  const first = head ?? songsOf(tape).at(0);
  usePageWorld(first ? getAlbumWorld(first.album) : "moon-shaped-pool", 0.32);

  useEffect(() => {
    const read = () => open(window.location.hash);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [open]);

  // The last song of side A is over, and the deck turns the tape by itself
  const lastSide = useRef(playingSide);
  useEffect(() => {
    if (playingSide !== null && lastSide.current !== null && playingSide !== lastSide.current) turnOver(playingSide);
    lastSide.current = playingSide;
  }, [playingSide, turnOver]);

  /** Both sides are lined up, so side B follows side A */
  const playFrom = (seconds: number) => {
    const { index: at, into } = songAt(songs, seconds);
    playInOrder(songsOf(tape), (side === 1 ? tape.sides[0].length : 0) + at, into);
  };
  const release = (seconds: number) => {
    setHeld(null);
    audioEngine.setDive(false);
    wind(seconds);
    if (!isUp) return;
    const { index: at, into } = songAt(songs, seconds);
    if (at === index) seek(into);
    else if (isPlaying) playFrom(seconds);
    else {
      // Wound while it was paused: it stays quiet until Play
      playFrom(seconds);
      pause();
    }
  };
  const flip = () => {
    tick();
    turnOver();
  };
  const leave = () => {
    window.history.replaceState(null, "", window.location.pathname);
    leaveGuest();
  };
  const move = (from: number, step: number) => {
    const next = [...songs];
    const to = from + step;
    if (!next[to]) return;
    [next[from], next[to]] = [next[to], next[from]];
    reorder(next);
  };

  return (
    <div className="has-player">
      <section className="px-6 pt-24 md:px-12 short:pt-16">
        <h1 className="text-[clamp(2.4rem,11vw,5rem)] leading-[0.92] font-black tracking-[-0.05em] text-white short:mb-3 short:text-3xl">
          {guest ? "A tape for you" : "Your tape"}
        </h1>
        <p className="mt-3 mb-7 short:hidden max-w-[42ch] text-base leading-relaxed text-white/85">
          {guest
            ? "Somebody recorded this and gave it to you. Turn a reel with your finger to wind it."
            : "Half an hour on each side. Turn a reel with your finger to wind it, and swipe the tape to turn it over."}
        </p>

        <Cassette
          side={side}
          position={position}
          length={length}
          isRunning={isRunning}
          at={head?.track.title ?? ""}
          onWind={(seconds) => {
            if (held === null && isRunning) audioEngine.setDive(true);
            setHeld(seconds);
          }}
          onWindEnd={release}
          onTurnOver={flip}
          label={
            guest ? (
              <p className={`flex h-full items-center truncate text-black ${rockSalt.className}`}>{tape.name || "No name"}</p>
            ) : (
              <input
                aria-label="Name of the tape"
                placeholder="Write a name"
                value={tape.name}
                maxLength={NAME_LENGTH}
                enterKeyHint="done"
                onChange={(e) => rename(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                className={`h-full w-full bg-transparent text-base text-black outline-none placeholder:text-black/55 focus-visible:bg-black/8 ${rockSalt.className}`}
              />
            )
          }
        />

        <p aria-hidden className="mx-auto mt-4 flex max-w-xl items-baseline justify-between gap-4 text-white short:max-w-sm">
          <span className="truncate text-base font-bold tracking-[-0.02em]">{head?.track.title ?? "Nothing recorded on this side"}</span>
          <span className="shrink-0 text-sm text-white/75 tabular-nums">
            {formatTime(position)} / {formatTime(length)}
          </span>
        </p>

        <div className="mx-auto mt-4 flex max-w-xl flex-wrap items-center gap-x-2 gap-y-3 short:max-w-sm">
          <button
            type="button"
            disabled={!songs.length}
            onClick={() => (isRunning ? pause() : isUp ? resume() : playFrom(position))}
            className={`${PILL} bg-white text-black hover:bg-white/85`}
          >
            {isRunning ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
            {isRunning ? "Pause" : `Play side ${SIDE_NAMES[side]}`}
          </button>
          <button type="button" onClick={flip} className={`${PILL} text-white hover:text-white/75`}>
            <RotateCcw aria-hidden size={18} />
            Turn over
          </button>
          {!guest && !isEmpty(tape) && <GiveTape tape={tape} />}
          {guest && (
            <div className="flex w-full flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  keepGuest();
                  window.history.replaceState(null, "", window.location.pathname);
                }}
                className={`${PILL} bg-white/15 text-white hover:bg-white/25`}
              >
                {isEmpty(mine) ? "Keep it" : "Keep it instead of mine"}
              </button>
              <button type="button" onClick={leave} className={`${PILL} text-white hover:text-white/75`}>
                {isEmpty(mine) ? "Make my own" : "Back to my tape"}
              </button>
            </div>
          )}
        </div>

        <Reorder.Group
          axis="y"
          aria-label={`Side ${SIDE_NAMES[side]}`}
          values={songs.map(({ album, track }) => trackKey(album, track))}
          onReorder={(keys: string[]) => {
            if (!guest) reorder(keys.map((key) => songs.find(({ album, track }) => trackKey(album, track) === key)!));
          }}
          className="mx-auto mt-6 max-w-xl"
        >
          {songs.map((song, i) => (
            <Row
              key={trackKey(song.album, song.track)}
              song={song}
              isCurrent={i === index}
              isPlaying={isPlaying}
              onMove={guest ? undefined : (step) => move(i, step)}
              onRemove={guest ? undefined : () => toggle(song)}
              onPlay={() => playFrom(lengthOf(songs.slice(0, i)))}
            />
          ))}
        </Reorder.Group>
      </section>

      {!guest && <SongPicker />}
    </div>
  );
}
