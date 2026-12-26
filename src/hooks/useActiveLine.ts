"use client";

import { useEffect, useState } from "react";
import { audioEngine } from "@/lib/audio-engine";
import { activeLineIndex, LYRIC_LEAD, type Lyrics } from "@/lib/lyrics";
import { usePlayerStore } from "@/store/player-store";

const lineAt = (lyrics: Lyrics | null, time: number) => (lyrics ? activeLineIndex(lyrics, time, LYRIC_LEAD) : -1);

/**
 * The line being sung, or -1. While the song plays, the time is read from the player on every
 * frame: the store only hears it about four times a second, which is late for a fast line.
 */
export function useActiveLine(lyrics: Lyrics | null): number {
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const resting = usePlayerStore((s) => (isPlaying ? null : lineAt(lyrics, s.progress)));
  const [playing, setPlaying] = useState(() => lineAt(lyrics, usePlayerStore.getState().progress));

  useEffect(() => {
    if (!isPlaying || !lyrics?.synced) return;
    let frame = 0;
    const follow = () => {
      setPlaying(lineAt(lyrics, audioEngine.currentTime));
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [isPlaying, lyrics]);

  // Until the first frame of new lyrics, the old number may be past their end
  return resting ?? Math.min(playing, (lyrics?.lines.length ?? 0) - 1);
}
