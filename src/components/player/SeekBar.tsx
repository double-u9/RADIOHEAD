"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { audioEngine } from "@/lib/audio-engine";
import { liveCanvas } from "@/lib/live-canvas";
import { activeLineIndex, type Lyrics } from "@/lib/lyrics";
import { formatTime } from "@/lib/player-media";
import { usePlayerStore } from "@/store/player-store";
import { FOCUS_RING } from "./controls";

const POINTS = 90;
const KEY_STEP = 5;

interface SeekBarProps {
  lyrics?: Lyrics | null;
  /** Tallest the wave may get, in pixels */
  amplitude: number;
  className?: string;
}

/**
 * The played part of the track is a live wire that vibrates with the sound;
 * the rest is a still line. Hovering shows the time and the lyric at that point.
 */
export default function SeekBar({ lyrics, amplitude, className = "" }: SeekBarProps) {
  const progress = usePlayerStore((s) => s.progress);
  const duration = usePlayerStore((s) => s.duration);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const seek = usePlayerStore((s) => s.seek);
  const reducedMotion = useReducedMotion();

  const barRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wave = useRef(new Float32Array(POINTS));
  const [dragTime, setDragTime] = useState<number | null>(null);
  const [hoverTime, setHoverTime] = useState<number | null>(null);

  const shown = dragTime ?? Math.min(progress, duration || progress);

  const timeAt = useCallback(
    (clientX: number) => {
      const rect = barRef.current!.getBoundingClientRect();
      return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) * duration;
    },
    [duration]
  );

  useEffect(() => {
    if (!canvasRef.current) return;
    const live = liveCanvas(canvasRef.current, (ctx, { width, height, color }) => {
      const now = dragTime ?? (isPlaying ? audioEngine.currentTime : progress);
      const head = duration > 0 ? Math.min(1, now / duration) * width : 0;
      const middle = height / 2;

      const samples = isPlaying && !reducedMotion ? audioEngine.readWave() : null;
      let moving = false;
      for (let i = 0; i < POINTS; i++) {
        const target = samples ? (samples[i * 11] - 128) / 128 : 0;
        wave.current[i] += (target - wave.current[i]) * 0.36;
        if (Math.abs(wave.current[i]) > 0.002) moving = true;
      }

      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
      ctx.beginPath();
      ctx.moveTo(head, middle);
      ctx.lineTo(width, middle);
      ctx.stroke();

      const gradient = ctx.createLinearGradient(0, 0, Math.max(head, 1), 0);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, "#fff");
      ctx.strokeStyle = gradient;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(0, middle);
      const step = width / POINTS;
      for (let x = step; x < head; x += step) {
        // Pinned at both ends, like a string
        const pinned = Math.min(1, x / 60, (head - x) / 60);
        const y = Math.tanh(wave.current[Math.floor(x / step) % POINTS] * 3.5) * amplitude * pinned;
        ctx.lineTo(x, middle + y);
      }
      ctx.lineTo(head, middle);
      ctx.stroke();

      ctx.fillStyle = "#fff";
      const needle = dragTime === null ? 12 : 20;
      ctx.fillRect(Math.min(Math.max(head - 1, 0), width - 2), middle - needle / 2, 2, needle);
      return isPlaying || moving;
    });
    return live.stop;
    // While playing, the loop reads the time from the engine itself
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, isPlaying ? 0 : progress, duration, dragTime, amplitude, reducedMotion]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || e.button !== 0 || !duration) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragTime(timeAt(e.clientX));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!duration) return;
    const time = timeAt(e.clientX);
    if (dragTime !== null) setDragTime(time);
    if (e.pointerType === "mouse" || dragTime !== null) setHoverTime(time);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragTime === null) return;
    seek(timeAt(e.clientX));
    setDragTime(null);
    if (e.pointerType !== "mouse") setHoverTime(null);
  };

  const cancel = () => {
    setDragTime(null);
    setHoverTime(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const targets: Record<string, number> = {
      ArrowRight: progress + KEY_STEP,
      ArrowUp: progress + KEY_STEP,
      ArrowLeft: progress - KEY_STEP,
      ArrowDown: progress - KEY_STEP,
      PageUp: progress + 30,
      PageDown: progress - 30,
      Home: 0,
      End: duration - 1,
    };
    if (!(e.key in targets) || !duration) return;
    e.preventDefault();
    e.stopPropagation();
    seek(Math.max(0, Math.min(targets[e.key], duration - 1)));
  };

  const previewLine =
    hoverTime !== null && lyrics?.synced
      ? lyrics.lines[activeLineIndex(lyrics, hoverTime)]?.text
      : undefined;

  return (
    <div
      ref={barRef}
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(shown)}
      aria-valuetext={`${formatTime(shown)} of ${formatTime(duration)}`}
      // Keeps the focus ring for people who reach the bar with the keyboard
      onMouseDown={(e) => e.preventDefault()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={cancel}
      onPointerLeave={() => dragTime === null && setHoverTime(null)}
      onKeyDown={handleKeyDown}
      data-cursor-hover
      className={`relative cursor-pointer touch-none select-none ${FOCUS_RING} ${className}`}
    >
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none block h-full w-full text-(--mood)" />
      {hoverTime !== null && duration > 0 && (
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-full max-w-[min(24rem,80vw)] whitespace-nowrap text-xs"
          style={{
            left: `${(hoverTime / duration) * 100}%`,
            // Slides from left-aligned to right-aligned so it never leaves the screen
            transform: `translateX(-${(hoverTime / duration) * 100}%)`,
          }}
        >
          <span className="flex items-baseline gap-2 bg-black/85 px-2.5 py-1.5 text-white">
            <span className="tabular-nums">{formatTime(hoverTime)}</span>
            {previewLine && <span className="truncate text-white/70">{previewLine}</span>}
          </span>
        </div>
      )}
    </div>
  );
}
