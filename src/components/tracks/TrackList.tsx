"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, ListPlus, Play } from "lucide-react";
import { FOCUS_RING, IconButton, PlayingBars } from "@/components/player/controls";
import { SaveTrackButton } from "@/components/phone/SaveButtons";
import LiveWave from "@/components/tracks/LiveWave";
import { getCoverUrl, trackKey } from "@/lib/player-media";
import { usePlayerStore } from "@/store/player-store";
import type { Album, Track } from "@/types";

function Notes({ track }: { track: Track }) {
  return (
    <div className="flex max-w-3xl flex-col gap-4 pt-1 pr-2 pb-7 pl-14 text-sm leading-relaxed text-white/80 md:text-base md:pl-16">
      {track.description && <p className="text-white">{track.description}</p>}
      {!!track.funFacts?.length && (
        <ul className="flex list-disc flex-col gap-2 pl-4 marker:text-white/40">
          {track.funFacts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      )}
      {track.productionNotes && <p className="italic">{track.productionNotes}</p>}
    </div>
  );
}

export function QueueButton({ album, track }: { album: Album; track: Track }) {
  const [added, setAdded] = useState(false);
  return (
    <IconButton
      label={added ? `${track.title} was added to the queue` : `Add ${track.title} to the queue`}
      onClick={() => {
        usePlayerStore.getState().addToQueue(album, track);
        setAdded(true);
        setTimeout(() => setAdded(false), 1600);
      }}
    >
      {added ? <Check size={18} strokeWidth={2} /> : <ListPlus size={18} strokeWidth={1.75} />}
    </IconButton>
  );
}

interface TrackListProps {
  album: Album;
  /** Fewer than the album has when the list is filtered */
  tracks?: Track[];
  /** Show each track's own cover in place of its number */
  covers?: boolean;
}

/** The songs of an album or collection, each with its story. */
export default function TrackList({ album, tracks = album.tracks, covers = false }: TrackListProps) {
  const [open, setOpen] = useState<string | null>(null);
  const activeFile = usePlayerStore((s) => (s.currentAlbum?.id === album.id ? s.currentTrack?.fileName : null));
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const hasQueue = usePlayerStore((s) => s.currentTrack !== null);
  const { playTrack, togglePlay } = usePlayerStore.getState();

  return (
    <ol className="flex flex-col">
      {tracks.map((track) => {
        const isActive = track.fileName === activeFile;
        const isOpen = open === track.fileName;
        const hasNotes = !!(track.description || track.funFacts?.length || track.productionNotes);
        return (
          <li key={trackKey(album, track)} className="border-t border-white/15 last:border-b">
            <div className="relative flex items-center">
              {isActive && <LiveWave isPlaying={isPlaying} />}
              <button
                type="button"
                aria-label={`${isActive && isPlaying ? "Pause" : "Play"} ${track.title}`}
                onClick={() => (isActive ? togglePlay() : playTrack(album, track))}
                className={`group relative flex min-h-18 min-w-0 flex-1 items-center gap-3 py-3 text-left ${FOCUS_RING}`}
              >
                <span className="relative flex h-11 w-10 shrink-0 items-center justify-center overflow-hidden text-sm font-semibold text-(--mood) tabular-nums md:w-12">
                  {covers && (
                    <Image
                      src={getCoverUrl(album, track)}
                      alt=""
                      fill
                      sizes="48px"
                      className={`object-cover transition ${isActive ? "brightness-40" : "group-hover:brightness-40"}`}
                    />
                  )}
                  <span className="relative">
                    {isActive ? (
                      <PlayingBars paused={!isPlaying} />
                    ) : (
                      <>
                        {!covers && <span className="group-hover:hidden">{track.number}</span>}
                        <Play size={15} fill="currentColor" className="hidden text-white group-hover:block" />
                      </>
                    )}
                  </span>
                </span>
                <span
                  className={`tune-row min-w-0 flex-1 leading-[1.05] font-black tracking-[-0.035em] text-balance break-words transition-colors ${
                    covers ? "text-xl md:text-3xl" : "text-[min(1.6rem,6.4vw)] md:text-5xl"
                  } ${isActive ? "text-(--mood)" : "text-white group-hover:text-(--mood) group-active:text-(--mood)"}`}
                >
                  {track.title}
                  <span className="mt-1.5 block text-xs font-medium tracking-normal text-white/70 tabular-nums md:hidden">
                    {track.duration}
                  </span>
                </span>
                <span className="hidden shrink-0 px-1 text-sm text-white/70 tabular-nums md:block">{track.duration}</span>
              </button>
              {hasQueue && <QueueButton album={album} track={track} />}
              <SaveTrackButton album={album} track={track} />
              {hasNotes && (
                <IconButton
                  label={`Story of ${track.title}`}
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : track.fileName)}
                >
                  <ChevronDown
                    size={19}
                    strokeWidth={1.75}
                    className={`transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
                  />
                </IconButton>
              )}
            </div>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div className="pt-3">
                    <Notes track={track} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ol>
  );
}
