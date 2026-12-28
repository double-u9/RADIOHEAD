"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { useActiveLine } from "@/hooks/useActiveLine";
import { sungFor, type Lyrics } from "@/lib/lyrics";
import { usePlayerStore } from "@/store/player-store";
import HandText from "@/components/text/HandText";
import type { SceneId } from "@/lib/world/scene";
import { FOCUS_RING } from "./controls";

/** After the listener scrolls by hand, wait before following the song again. */
const RESUME_FOLLOW_MS = 3500;

interface LyricsPanelProps {
  lyrics: Lyrics | null;
  loading: boolean;
  world: SceneId;
}

export default function LyricsPanel({ lyrics, loading, world }: LyricsPanelProps) {
  const active = useActiveLine(lyrics);
  const seek = usePlayerStore((s) => s.seek);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const reducedMotion = useReducedMotion();
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastTouched = useRef(0);
  const hasPlaced = useRef(false);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container || !lyrics?.synced) return;
    if (Date.now() - lastTouched.current < RESUME_FOLLOW_MS) return;
    const line = container.querySelector<HTMLElement>(`[data-line="${Math.max(active, 0)}"]`);
    if (!line) return;
    container.scrollTo({
      top: line.offsetTop - container.clientHeight * 0.36 + line.offsetHeight / 2,
      behavior: hasPlaced.current && !reducedMotion ? "smooth" : "instant",
    });
    hasPlaced.current = true;
  }, [active, lyrics, reducedMotion]);

  if (!lyrics) {
    return (
      <p role="status" className="flex h-full items-center justify-center text-sm text-white/60">
        {loading ? "Loading lyrics…" : "No lyrics for this track"}
      </p>
    );
  }

  const markTouched = () => {
    lastTouched.current = Date.now();
  };

  return (
    <div
      ref={scrollRef}
      onWheel={markTouched}
      onTouchMove={markTouched}
      tabIndex={0}
      role="region"
      aria-label="Lyrics"
      className={`player-fade scrollbar-hide relative h-full overflow-y-auto overscroll-contain ${FOCUS_RING}`}
    >
      {lyrics.synced ? (
        <div className="flex flex-col items-start pt-[30vh] pb-[45vh] short:pt-[10vh]">
          {lyrics.lines.map(({ time, text }, i) => {
            const distance = Math.abs(i - active);
            return (
              <button
                key={i}
                type="button"
                data-line={i}
                aria-current={i === active || undefined}
                aria-label={text ? undefined : "Instrumental"}
                onClick={() => {
                  lastTouched.current = 0;
                  seek(time ?? 0);
                }}
                className={`origin-left px-2 py-2 text-left text-[clamp(2rem,4vw,3.6rem)] leading-[1.05] font-black tracking-[-0.035em] text-white transition-[opacity,transform] duration-500 hover:opacity-100! ${FOCUS_RING}`}
                style={{
                  opacity: i === active ? 1 : Math.max(0.28, 0.66 - distance * 0.07),
                  transform: i === active ? "none" : "scale(0.72)",
                }}
              >
                {text ? (
                  <HandText text={text} world={world} isSung={i === active} seconds={sungFor(lyrics, i)} isPaused={!isPlaying} />
                ) : (
                  <span aria-hidden className="text-[0.6em] tracking-[0.3em]">
                    •••
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-1.5 px-2 pt-10 pb-32 text-xl leading-snug font-semibold text-white/85 lg:text-2xl">
          {lyrics.lines.map(({ text }, i) => (
            <p key={i} className="min-h-4">
              {text}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
