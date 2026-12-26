"use client";

import { useEffect, useRef, useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { GripVertical, Heart, X } from "lucide-react";
import { formatTime, trackKey } from "@/lib/player-media";
import { usePlayerStore } from "@/store/player-store";
import type { QueueItem } from "@/types";
import { FOCUS_RING, IconButton, PlayingBars } from "./controls";

const trackLength = (track: QueueItem["track"]) =>
  track.durationSeconds ? formatTime(track.durationSeconds) : track.duration;

function QueueRow({ item, index }: { item: QueueItem; index: number }) {
  const isCurrent = usePlayerStore((s) => s.queueIndex === index);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const { playQueueIndex, removeFromQueue, reorderQueue } = usePlayerStore.getState();
  const drag = useDragControls();

  const moveBy = (step: number) => {
    const queue = [...usePlayerStore.getState().queue];
    const target = index + step;
    if (target < 0 || target >= queue.length) return;
    [queue[index], queue[target]] = [queue[target], queue[index]];
    reorderQueue(queue);
  };

  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={drag}
      data-current={isCurrent || undefined}
      whileDrag={{ backgroundColor: "rgba(255,255,255,0.14)", zIndex: 1 }}
      className={`group relative flex items-center ${isCurrent ? "" : "hover:bg-white/5"}`}
    >
      <button
        type="button"
        aria-label={`Move ${item.track.title}. Use the up and down arrow keys.`}
        onPointerDown={(e) => drag.start(e)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
          e.preventDefault();
          e.stopPropagation();
          moveBy(e.key === "ArrowUp" ? -1 : 1);
        }}
        className={`flex h-14 w-9 shrink-0 cursor-grab touch-none items-center justify-center text-white/40 hover:text-white ${FOCUS_RING}`}
      >
        <GripVertical size={16} />
      </button>
      <button
        type="button"
        aria-current={isCurrent || undefined}
        onClick={() => playQueueIndex(index)}
        className={`flex h-14 min-w-0 flex-1 items-center gap-3 text-left ${FOCUS_RING}`}
      >
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-lg leading-snug font-bold tracking-tight ${isCurrent ? "text-(--mood)" : "text-white/85"}`}>
            {item.track.title}
          </span>
          <span className="block truncate text-xs text-white/55">{item.album.title}</span>
        </span>
        {isCurrent ? (
          <PlayingBars paused={!isPlaying} />
        ) : (
          <span className="text-xs text-white/55 tabular-nums">{trackLength(item.track)}</span>
        )}
      </button>
      {isCurrent ? (
        <span className="w-11 shrink-0" />
      ) : (
        <IconButton
          label={`Remove ${item.track.title} from the queue`}
          onClick={() => removeFromQueue(item.uid)}
          className="opacity-60 lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100"
        >
          <X size={15} />
        </IconButton>
      )}
    </Reorder.Item>
  );
}

function Favourites() {
  const favourites = usePlayerStore((s) => s.favourites);
  const currentKey = usePlayerStore((s) =>
    s.currentAlbum && s.currentTrack ? trackKey(s.currentAlbum, s.currentTrack) : null
  );
  const { playFavourite, toggleFavourite } = usePlayerStore.getState();

  if (!favourites.length) {
    return (
      <p className="px-9 py-10 text-sm text-white/60">
        Tap the heart while a track plays, and it will be kept here.
      </p>
    );
  }
  return (
    <ul>
      {favourites.map(({ album, track }, i) => {
        const key = trackKey(album, track);
        return (
          <li key={key} className={`flex items-center pl-4 ${key === currentKey ? "bg-white/10" : "hover:bg-white/5"}`}>
            <button
              type="button"
              onClick={() => playFavourite(i)}
              className={`flex h-14 min-w-0 flex-1 items-center gap-3 text-left ${FOCUS_RING}`}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-lg leading-snug font-bold tracking-tight text-white/90">{track.title}</span>
                <span className="block truncate text-xs text-white/55">{album.title}</span>
              </span>
              <span className="text-xs text-white/55 tabular-nums">{trackLength(track)}</span>
            </button>
            <IconButton label={`Remove ${track.title} from favourites`} onClick={() => toggleFavourite(album, track)}>
              <Heart size={15} fill="currentColor" />
            </IconButton>
          </li>
        );
      })}
    </ul>
  );
}

export default function QueuePanel() {
  const [view, setView] = useState<"queue" | "favourites">("queue");
  const queue = usePlayerStore((s) => s.queue);
  const reorderQueue = usePlayerStore((s) => s.reorderQueue);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Open with the current track in sight
  useEffect(() => {
    const container = scrollRef.current;
    const current = container?.querySelector<HTMLElement>("[data-current]");
    if (container && current) container.scrollTop = current.offsetTop - container.clientHeight / 3;
  }, [view]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex gap-5 px-4 pb-3">
        {(["queue", "favourites"] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={view === id}
            onClick={() => setView(id)}
            className={`h-11 text-2xl font-black tracking-[-0.03em] transition-colors ${FOCUS_RING} ${
              view === id ? "text-white" : "text-white/50 hover:text-white"
            }`}
          >
            {id === "queue" ? "Up next" : "Favourites"}
          </button>
        ))}
      </div>
      <div ref={scrollRef} className="scrollbar-hide relative min-h-0 flex-1 overflow-y-auto overscroll-contain pb-6">
        {view === "queue" ? (
          <Reorder.Group axis="y" values={queue} onReorder={reorderQueue}>
            {queue.map((item, i) => (
              <QueueRow key={item.uid} item={item} index={i} />
            ))}
          </Reorder.Group>
        ) : (
          <Favourites />
        )}
      </div>
    </div>
  );
}
