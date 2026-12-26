"use client";

import { Pause, Play } from "lucide-react";
import { FOCUS_RING } from "@/components/player/controls";
import { usePlayerStore } from "@/store/player-store";
import type { Album } from "@/types";

/** Plays an album from the start, or pauses it when it is the one playing. */
export default function PlayButton({ album }: { album: Album }) {
  const isCurrent = usePlayerStore((s) => s.currentAlbum?.id === album.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying) && isCurrent;
  const { playAlbum, togglePlay } = usePlayerStore.getState();

  return (
    <button
      type="button"
      disabled={!album.tracks.length}
      onClick={() => (isCurrent ? togglePlay() : playAlbum(album))}
      className={`flex h-12 shrink-0 items-center gap-2.5 rounded-full bg-white px-6 text-sm font-semibold text-black transition hover:bg-white/85 active:scale-95 disabled:opacity-40 ${FOCUS_RING}`}
    >
      {isPlaying ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
      {isPlaying ? "Pause" : isCurrent ? "Continue" : "Play"}
    </button>
  );
}
