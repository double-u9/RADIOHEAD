"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useSavedSongs } from "@/hooks/useSavedSongs";
import { useBackButton } from "@/hooks/useBackButton";
import { useLyrics } from "@/hooks/useLyrics";
import { getCoverUrl } from "@/lib/player-media";
import { usePlayerStore } from "@/store/player-store";
import { useWorldStore } from "@/store/world-store";
import { IconButton } from "./controls";
import FullscreenPlayer from "./FullscreenPlayer";
import MiniPlayer from "./MiniPlayer";
import QueuePanel from "./QueuePanel";
import ShortcutsDialog from "./ShortcutsDialog";

function useKeyboardShortcuts() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const s = usePlayerStore.getState();
      const target = e.target as HTMLElement;
      const world = useWorldStore.getState();
      if (world.guessing) return;
      const isTyping = target.closest?.("textarea, select, [contenteditable], input:not([type='range'])");
      if (e.code === "KeyH" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping && !s.isHelpOpen) {
        if (s.isExpanded) s.toggleExpanded();
        world.setVanished(!world.vanished && !world.unavailable);
        return;
      }
      if (!s.currentTrack || s.isHelpOpen || e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTyping) return;
      // Let focused buttons, links and sliders keep their own keys
      if (e.code === "Space" && !world.vanished && target.closest?.("button, a")) return;
      if (e.code.startsWith("Arrow") && target.closest?.("input")) return;

      const openPanel = (panel: "lyrics" | "queue" | "sound") =>
        s.isExpanded ? s.togglePanel(panel) : s.openPanel(panel);

      const actions: Record<string, () => void> = {
        Space: s.togglePlay,
        ArrowRight: () => s.seek(Math.min(s.progress + 10, s.duration)),
        ArrowLeft: () => s.seek(Math.max(s.progress - 10, 0)),
        ArrowUp: () => s.setVolume(Math.min(s.volume + 0.1, 1)),
        ArrowDown: () => s.setVolume(Math.max(s.volume - 0.1, 0)),
        KeyM: s.toggleMute,
        KeyN: s.next,
        KeyP: s.previous,
        KeyL: () => openPanel("lyrics"),
        KeyQ: () => (s.isExpanded ? s.togglePanel("queue") : s.toggleQueue()),
        KeyE: () => openPanel("sound"),
        KeyS: s.toggleShuffle,
        KeyR: s.toggleRepeat,
        KeyF: () => s.toggleFavourite(s.currentAlbum!, s.currentTrack!),
      };

      if (e.key === "?") s.toggleHelp();
      else if (e.code === "Escape") {
        if (world.vanished) return; // Escape only brings the page back
        if (s.isExpanded) s.toggleExpanded();
        else if (s.isQueueOpen) s.toggleQueue();
      } else if (actions[e.code]) {
        e.preventDefault();
        // Holding a key repeats seeking and volume only
        if (!e.repeat || e.code.startsWith("Arrow")) actions[e.code]();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}

/** Lock screen, headset and media key controls. */
function useMediaSession() {
  const isGuessing = useWorldStore((s) => s.guessing);
  const album = usePlayerStore((s) => s.currentAlbum);
  const track = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  useEffect(() => {
    if (!("mediaSession" in navigator) || !track || !album) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: isGuessing ? "Name the song" : track.title,
      artist: "Radiohead",
      album: isGuessing ? "" : album.title,
      artwork: isGuessing ? [] : [{ src: new URL(getCoverUrl(album, track), location.origin).href, sizes: "512x512" }],
    });
  }, [album, track, isGuessing]);

  useEffect(() => {
    if (!("mediaSession" in navigator) || !track) return;
    navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";
  }, [track, isPlaying]);

  // Where the song is, for the bar on the lock screen. It moves by itself between two calls.
  useEffect(() => {
    if (!navigator.mediaSession?.setPositionState) return;
    let told = { at: 0, position: 0 };
    return usePlayerStore.subscribe((state, previous) => {
      const { duration, progress } = state;
      if (!duration) return;
      const expected = told.position + (previous.isPlaying ? (Date.now() - told.at) / 1000 : 0);
      const isExpected =
        state.isPlaying === previous.isPlaying &&
        duration === previous.duration &&
        state.currentTrack === previous.currentTrack &&
        Math.abs(progress - expected) < 2;
      if (isExpected) return;
      told = { at: Date.now(), position: progress };
      navigator.mediaSession.setPositionState({ duration, position: Math.min(progress, duration) });
    });
  }, []);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const { resume, pause, previous, next, seek } = usePlayerStore.getState();
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ["play", resume],
      ["pause", pause],
      ["previoustrack", previous],
      ["nexttrack", next],
      ["seekto", (details) => seek(details.seekTime ?? 0)],
    ];
    for (const [action, handler] of handlers) {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // This browser does not know the action
      }
    }
  }, []);
}

function useSleepTimer() {
  const sleepAt = usePlayerStore((s) => s.sleepAt);
  useEffect(() => {
    if (!sleepAt) return;
    const timer = setTimeout(() => {
      const { pause, setSleep } = usePlayerStore.getState();
      pause();
      setSleep(null);
    }, sleepAt - Date.now());
    return () => clearTimeout(timer);
  }, [sleepAt]);
}

export default function FloatingPlayer() {
  const album = usePlayerStore((s) => s.currentAlbum);
  const track = usePlayerStore((s) => s.currentTrack);
  const isExpanded = usePlayerStore((s) => s.isExpanded);
  const isQueueOpen = usePlayerStore((s) => s.isQueueOpen);
  const isHelpOpen = usePlayerStore((s) => s.isHelpOpen);
  const toggleQueue = usePlayerStore((s) => s.toggleQueue);
  const isGuessing = useWorldStore((s) => s.guessing);
  const { available, loading, lyrics } = useLyrics(album, track);

  useEffect(() => usePlayerStore.getState().init(), []);
  useKeyboardShortcuts();
  useMediaSession();
  useSavedSongs();
  useSleepTimer();
  useBackButton(isQueueOpen && !isExpanded, () => usePlayerStore.setState({ isQueueOpen: false }));

  if (!album || !track || isGuessing) return null;

  return (
    <>
      <AnimatePresence>
        {isExpanded && (
          <FullscreenPlayer
            key="fullscreen"
            album={album}
            track={track}
            lyrics={lyrics}
            lyricsAvailable={available}
            lyricsLoading={loading}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isQueueOpen && !isExpanded && (
          <motion.aside
            key="queue"
            aria-label="Queue"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-0 right-0 bottom-0 z-[55] flex w-[min(24rem,100vw)] flex-col bg-neutral-950 pt-4"
          >
            <IconButton label="Close queue" shortcut="Q" onClick={toggleQueue} className="absolute! top-4 right-3 z-10">
              <X size={18} />
            </IconButton>
            <QueuePanel />
          </motion.aside>
        )}
      </AnimatePresence>

      {!isExpanded && <MiniPlayer album={album} track={track} lyrics={lyrics} lyricsAvailable={available} />}
      {isHelpOpen && <ShortcutsDialog />}
    </>
  );
}
