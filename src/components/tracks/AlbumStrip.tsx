"use client";

import { useRef, useState } from "react";
import { FOCUS_RING } from "@/components/player/controls";
import TunedText from "@/components/text/TunedText";
import { formatTime } from "@/lib/player-media";
import { tick } from "@/lib/tick";
import { usePlayerStore } from "@/store/player-store";
import type { Album } from "@/types";

const DRAG_START_PX = 8;

/**
 * The whole album as a skyline. Each song is as wide and as tall as it is long, and fills as
 * it plays. A thumb that slides along it reads the names, and plays the song it lets go of.
 */
export default function AlbumStrip({ album }: { album: Album }) {
  const activeFile = usePlayerStore((s) => (s.currentAlbum?.id === album.id ? s.currentTrack?.fileName : null));
  const played = usePlayerStore((s) =>
    s.currentAlbum?.id === album.id && s.duration ? Math.round((s.progress / s.duration) * 200) / 2 : 0
  );
  const { playTrack, togglePlay } = usePlayerStore.getState();
  const slide = useRef<{ x: number; isSliding: boolean } | null>(null);
  const wasSlide = useRef(false);
  const [pointed, setPointed] = useState<number | null>(null);
  const longest = Math.max(...album.tracks.map(({ durationSeconds }) => durationSeconds));

  const point = (index: number | null) => {
    if (index === pointed) return;
    setPointed(index);
    if (index !== null) tick();
  };
  const trackAt = (strip: HTMLElement, x: number) => {
    const index = [...strip.children].findIndex((song) => x < song.getBoundingClientRect().right);
    return index < 0 ? album.tracks.length - 1 : index;
  };
  const stop = () => {
    slide.current = null;
    setPointed(null);
  };
  const named = pointed === null ? null : album.tracks[pointed];

  return (
    <div className="flex flex-col gap-3">
      <p aria-hidden className="flex h-9 items-end justify-between gap-4 text-white">
        {named ? (
          <>
            <span className="truncate text-2xl leading-tight font-black tracking-[-0.03em]">
              <TunedText key={named.fileName} text={named.title} isOn duration={260} />
            </span>
            <span className="text-sm text-white/75 tabular-nums">{formatTime(named.durationSeconds)}</span>
          </>
        ) : (
          <span className="text-sm text-white/70">Slide along the album, let go to play</span>
        )}
      </p>
      <div
        className="flex h-20 w-full touch-pan-y items-end gap-0.5 select-none"
        onPointerDown={(e) => {
          wasSlide.current = false;
          if (e.isPrimary && e.button === 0) slide.current = { x: e.clientX, isSliding: false };
        }}
        onPointerMove={(e) => {
          const at = slide.current;
          if (e.pointerType === "mouse" && !at) return point(trackAt(e.currentTarget, e.clientX));
          if (!at || (!at.isSliding && Math.abs(e.clientX - at.x) < DRAG_START_PX)) return;
          if (!at.isSliding) e.currentTarget.setPointerCapture(e.pointerId);
          at.isSliding = wasSlide.current = true;
          point(trackAt(e.currentTarget, e.clientX));
        }}
        onPointerUp={() => {
          const track = slide.current?.isSliding && pointed !== null ? album.tracks[pointed] : null;
          stop();
          if (track && track.fileName !== activeFile) playTrack(album, track);
        }}
        onPointerCancel={stop}
        onPointerLeave={() => !slide.current?.isSliding && stop()}
        // The click that ends a slide is not a tap
        onClickCapture={(e) => wasSlide.current && e.detail > 0 && e.stopPropagation()}
      >
        {album.tracks.map((track, i) => {
          const isActive = track.fileName === activeFile;
          const label = `${track.title}, ${formatTime(track.durationSeconds)}`;
          return (
            <button
              key={track.fileName}
              type="button"
              aria-label={`Play ${label}`}
              onClick={() => (isActive ? togglePlay() : playTrack(album, track))}
              style={{ flexGrow: track.durationSeconds }}
              className={`relative flex h-full min-w-0 basis-0 items-end ${FOCUS_RING}`}
            >
              <span
                className={`relative block w-full origin-bottom overflow-hidden transition-[background-color,scale] duration-200 ${
                  pointed === i ? "scale-y-110 bg-(--mood)" : isActive ? "bg-white/45" : "bg-white/25"
                }`}
                style={{ height: `${20 + (track.durationSeconds / longest) ** 1.6 * 70}%` }}
              >
                {isActive && <span className="absolute inset-y-0 left-0 bg-(--mood)" style={{ width: `${played}%` }} />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
