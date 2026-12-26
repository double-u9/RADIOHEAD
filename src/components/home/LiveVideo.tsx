"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, X } from "lucide-react";
import { FOCUS_RING } from "@/components/player/controls";
import type { Member } from "@/data/members";
import { useBackButton } from "@/hooks/useBackButton";
import { useModal } from "@/hooks/useModal";
import { usePlayerStore } from "@/store/player-store";
import { useWorldStore } from "@/store/world-store";

type Live = Member["live"];

function Film({ live, onClose }: { live: Live; onClose: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useModal(rootRef, closeRef);
  useBackButton(true, onClose);

  // One band at a time
  useEffect(() => {
    if (usePlayerStore.getState().isPlaying) usePlayerStore.getState().pause();
    useWorldStore.setState({ watching: true });
    return () => useWorldStore.setState({ watching: false });
  }, []);

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal
      aria-label={live.title}
      tabIndex={-1}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") onClose();
      }}
      className="fixed inset-x-0 top-0 z-[80] flex h-dvh flex-col items-center justify-center gap-4 bg-black/96 outline-none md:px-16 short:gap-1"
    >
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${live.video}?autoplay=1&playsinline=1&rel=0`}
        title={live.title}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        className="aspect-video max-h-[78dvh] w-full max-w-6xl border-0 bg-black"
      />
      <div className="flex w-full max-w-6xl items-center justify-between gap-4 px-4 md:px-0">
        <a
          href={`https://www.youtube.com/watch?v=${live.video}`}
          target="_blank"
          rel="noreferrer"
          className={`flex min-h-11 items-center gap-2 text-sm text-white/85 underline-offset-4 hover:underline ${FOCUS_RING}`}
        >
          {live.title}
          <ExternalLink aria-hidden size={16} className="shrink-0" />
          <span className="sr-only">on YouTube</span>
        </a>
        <button
          ref={closeRef}
          type="button"
          aria-label="Close"
          onClick={onClose}
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 ${FOCUS_RING}`}
        >
          <X aria-hidden size={22} />
        </button>
      </div>
    </div>
  );
}

/** The band playing, from their own channel. Nothing is loaded from YouTube before it is asked for. */
export default function LiveVideo({ live, onClose }: { live: Live | null; onClose: () => void }) {
  return live ? createPortal(<Film live={live} onClose={onClose} />, document.body) : null;
}
