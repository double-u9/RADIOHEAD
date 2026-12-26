"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useBackButton } from "@/hooks/useBackButton";
import { useLyrics } from "@/hooks/useLyrics";
import { activeLineIndex, type Lyrics } from "@/lib/lyrics";
import { getAlbumWorld } from "@/lib/player-media";
import type { SceneId } from "@/lib/world/scene";
import { usePlayerStore } from "@/store/player-store";
import { useWorldStore } from "@/store/world-store";
import TunedText from "../text/TunedText";
import { FOCUS_RING } from "../player/controls";
import { LYRIC_LEAD } from "../player/LyricsPanel";

const HINT_MS = 4000;

function Line({ lyrics, world }: { lyrics: Lyrics; world: SceneId }) {
  const index = usePlayerStore((s) => activeLineIndex(lyrics, s.progress + LYRIC_LEAD));
  const text = lyrics.lines[index]?.text;
  return (
    <AnimatePresence mode="wait">
      {text && (
        <motion.span
          key={index}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          className="block leading-[0.98] font-black tracking-[-0.04em] text-balance text-white"
          style={{ fontSize: `clamp(2.2rem, min(${Math.max(7, 13 - text.length / 9)}vw, 14vh), 7rem)` }}
        >
          <TunedText text={text} isOn duration={450} world={world} />
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/** Everything is gone except the world and the words. A tap brings the page back. */
function Vanished() {
  const ref = useRef<HTMLButtonElement>(null);
  const track = usePlayerStore((s) => s.currentTrack);
  const album = usePlayerStore((s) => s.currentAlbum);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const setVanished = useWorldStore((s) => s.setVanished);
  const { lyrics } = useLyrics(album, track);
  const [hint, setHint] = useState(true);
  useBackButton(true, () => setVanished(false));

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    const timer = setTimeout(() => setHint(false), HINT_MS);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setVanished(false);
    };
    window.addEventListener("keydown", onKeyDown);

    // Keep a phone's screen on while it is the only thing to look at
    let lock: WakeLockSentinel | undefined;
    let closed = false;
    const stayAwake = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock
        ?.request("screen")
        .then((granted) => {
          if (closed) void granted.release();
          else lock = granted;
        })
        .catch(() => {});
    };
    stayAwake();
    // The browser drops the lock whenever the page is out of sight
    document.addEventListener("visibilitychange", stayAwake);
    return () => {
      closed = true;
      clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", stayAwake);
      void lock?.release();
      opener?.focus?.({ preventScroll: true });
    };
  }, [setVanished]);

  return (
    <motion.button
      ref={ref}
      type="button"
      aria-label="Bring the page back"
      onClick={() => setVanished(false)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="fixed inset-0 z-[70] flex flex-col items-center justify-end px-6 pb-[14vh] text-center mix-blend-difference outline-none"
    >
      {isPlaying && lyrics?.synced && track && <Line key={track.fileName} lyrics={lyrics} world={album ? getAlbumWorld(album) : "static"} />}
      <span
        className={`absolute inset-x-0 bottom-8 text-sm text-white/70 transition-opacity duration-1000 ${
          hint ? "opacity-100" : "opacity-0"
        }`}
      >
        Tap anywhere to come back
      </span>
    </motion.button>
  );
}

export default function Vanish() {
  const vanished = useWorldStore((s) => s.vanished);
  useEffect(() => {
    document.body.classList.toggle("vanished", vanished);
  }, [vanished]);
  return <AnimatePresence>{vanished && <Vanished />}</AnimatePresence>;
}

/** Named after the song. Hides the whole site and leaves its world. */
export function DisappearButton({ className = "" }: { className?: string }) {
  const unavailable = useWorldStore((s) => s.unavailable);
  if (unavailable) return null;
  return (
    <button
      type="button"
      title="Hide everything but the world (H)"
      onClick={() => useWorldStore.getState().setVanished(true)}
      className={`min-h-11 text-sm text-white/75 underline decoration-white/30 underline-offset-8 transition-colors hover:text-white hover:decoration-white ${FOCUS_RING} ${className}`}
    >
      Disappear completely
    </button>
  );
}
