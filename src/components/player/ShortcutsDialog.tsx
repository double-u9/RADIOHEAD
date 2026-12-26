"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { usePlayerStore } from "@/store/player-store";
import { IconButton } from "./controls";

const SHORTCUTS = [
  ["Space", "Play or pause"],
  ["← →", "Back or forward 10 seconds"],
  ["↑ ↓", "Volume"],
  ["N / P", "Next or previous track"],
  ["Hold D", "Sink the music under water"],
  ["L", "Lyrics"],
  ["Q", "Queue"],
  ["E", "Sound and equalizer"],
  ["S", "Shuffle"],
  ["R", "Repeat"],
  ["F", "Favourite"],
  ["M", "Mute"],
  ["/", "Search every song"],
  ["H", "Hide everything but the world"],
  ["Esc", "Close"],
];

export default function ShortcutsDialog() {
  const toggleHelp = usePlayerStore((s) => s.toggleHelp);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label="Keyboard shortcuts"
      onClose={toggleHelp}
      onKeyDown={(e) => e.key === "?" && ref.current?.close()}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      className="fixed inset-0 h-fit w-[min(26rem,calc(100vw-2rem))] bg-neutral-950 text-white outline-none backdrop:bg-black/70"
      style={{ margin: "auto" }}
    >
      <div className="flex flex-col gap-3 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold tracking-tight">Keyboard shortcuts</h2>
          <IconButton label="Close" onClick={() => ref.current?.close()}>
            <X size={18} />
          </IconButton>
        </div>
        <dl className="grid grid-cols-[6rem_1fr] gap-y-2.5 text-sm">
          {SHORTCUTS.map(([keys, action]) => (
            <div key={keys} className="contents">
              <dt className="font-semibold">{keys}</dt>
              <dd className="text-white/70">{action}</dd>
            </div>
          ))}
        </dl>
      </div>
    </dialog>
  );
}
