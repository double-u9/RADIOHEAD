"use client";

import { useRef, type ButtonHTMLAttributes } from "react";
import { Volume1, Volume2, VolumeX } from "lucide-react";
import { usePlayerStore } from "@/store/player-store";

export const FOCUS_RING =
  "outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  /** Shown in the tooltip next to the label */
  shortcut?: string;
  /** For on/off buttons. Leave out for plain actions. */
  pressed?: boolean;
}

/** A 44px icon button that leans towards the pointer. */
export function IconButton({
  label,
  shortcut,
  pressed,
  className = "",
  children,
  ...props
}: IconButtonProps) {
  const inner = useRef<HTMLSpanElement>(null);
  const lean = (x: number, y: number) => {
    if (inner.current) inner.current.style.transform = `translate(${x}px, ${y}px)`;
  };
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={shortcut ? `${label} (${shortcut})` : label}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const rect = e.currentTarget.getBoundingClientRect();
        lean(
          (e.clientX - rect.left - rect.width / 2) * 0.3,
          (e.clientY - rect.top - rect.height / 2) * 0.3
        );
      }}
      onPointerLeave={() => lean(0, 0)}
      className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors duration-200 active:scale-90 ${
        pressed ? "text-white" : "text-white/65 hover:text-white"
      } ${FOCUS_RING} ${className}`}
      {...props}
    >
      <span
        ref={inner}
        className="flex h-full w-full items-center justify-center transition-transform duration-200 ease-out motion-reduce:transform-none!"
      >
        {children}
      </span>
      {pressed && (
        <span
          aria-hidden
          className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-(--mood)"
        />
      )}
    </button>
  );
}

export function VolumeControl({ className = "" }: { className?: string }) {
  const volume = usePlayerStore((s) => (s.isMuted ? 0 : s.volume));
  const isMuted = usePlayerStore((s) => s.isMuted);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const Icon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <div className={`flex items-center ${className}`}>
      <IconButton label={isMuted ? "Unmute" : "Mute"} shortcut="M" onClick={toggleMute}>
        <Icon size={18} strokeWidth={1.75} />
      </IconButton>
      <input
        type="range"
        aria-label="Volume"
        aria-valuetext={`${Math.round(volume * 100)}%`}
        min={0}
        max={1}
        step={0.01}
        value={volume}
        onChange={(e) => setVolume(Number(e.target.value))}
        className="player-range w-full min-w-20"
        style={{ "--fill": `${volume * 100}%` } as React.CSSProperties}
      />
    </div>
  );
}

/** Three bars that dance next to the track that is playing. */
export function PlayingBars({ paused }: { paused: boolean }) {
  return (
    <span aria-hidden className="flex h-3.5 items-end gap-0.5">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="player-bar h-full w-0.5 bg-(--mood)"
          style={{ animationDelay: `${i * -0.27}s`, animationPlayState: paused ? "paused" : "running" }}
        />
      ))}
    </span>
  );
}
